// Built by /home/user/work/fylz/prebuild.mjs from the app's own viewer/src (TypeScript). Do not edit.
var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

// s:./view
var view_exports = {};
__export(view_exports, {
  default: () => view_default
});
var view_default;
var init_view = __esm({
  "s:./view"() {
    view_default = null;
  }
});

// s:libarchive.js
var libarchive_exports = {};
__export(libarchive_exports, {
  Archive: () => Archive
});
var Archive;
var init_libarchive = __esm({
  "s:libarchive.js"() {
    Archive = { init() {
    }, open() {
      throw Error("This archive format needs the full viewer.");
    } };
  }
});

// ../../../claude/mbaliga/fylz/viewer/src/core/detect.ts
var S = (mime, ext, magic, offset = 0) => ({ mime, ext, offset, magic });
var SIGNATURES = [
  // images
  S("image/png", "png", "89 50 4E 47 0D 0A 1A 0A"),
  S("image/jpeg", "jpg", "FF D8 FF"),
  S("image/gif", "gif", "47 49 46 38 37 61"),
  S("image/gif", "gif", "47 49 46 38 39 61"),
  S("image/bmp", "bmp", "42 4D ?? ?? ?? ?? 00 00 00 00"),
  S("image/vnd.microsoft.icon", "ico", "00 00 01 00"),
  S("image/x-cursor", "cur", "00 00 02 00"),
  S("image/tiff", "tif", "49 49 2A 00"),
  S("image/tiff", "tif", "4D 4D 00 2A"),
  S("image/vnd.adobe.photoshop", "psd", "38 42 50 53"),
  S("image/webp", "webp", "52 49 46 46 ?? ?? ?? ?? 57 45 42 50"),
  S("image/avif", "avif", "?? ?? ?? ?? 66 74 79 70 61 76 69 66"),
  S("image/avif", "avif", "?? ?? ?? ?? 66 74 79 70 61 76 69 73"),
  S("image/heic", "heic", "?? ?? ?? ?? 66 74 79 70 68 65 69 63"),
  S("image/heic", "heic", "?? ?? ?? ?? 66 74 79 70 68 65 69 78"),
  S("image/heic", "heic", "?? ?? ?? ?? 66 74 79 70 68 65 76 63"),
  S("image/heif", "heif", "?? ?? ?? ?? 66 74 79 70 6D 69 66 31"),
  S("image/heif", "heif", "?? ?? ?? ?? 66 74 79 70 6D 73 66 31"),
  S("image/jp2", "jp2", "00 00 00 0C 6A 50 20 20 0D 0A 87 0A"),
  S("image/x-exr", "exr", "76 2F 31 01"),
  S("image/vnd.radiance", "hdr", "23 3F 52 41 44 49 41 4E 43 45"),
  S("image/x-canon-cr2", "cr2", "49 49 2A 00 10 00 00 00 43 52"),
  S("image/x-fuji-raf", "raf", "46 55 4A 49 46 49 4C 4D"),
  S("image/x-olympus-orf", "orf", "49 49 52 4F"),
  S("image/x-panasonic-rw2", "rw2", "49 49 55 00"),
  // video / audio (ISO base media first)
  S("video/quicktime", "mov", "?? ?? ?? ?? 66 74 79 70 71 74 20 20"),
  S("audio/mp4", "m4a", "?? ?? ?? ?? 66 74 79 70 4D 34 41 20"),
  S("video/3gpp", "3gp", "?? ?? ?? ?? 66 74 79 70 33 67 70"),
  S("video/mp4", "mp4", "?? ?? ?? ?? 66 74 79 70"),
  S("video/webm", "webm", "1A 45 DF A3"),
  // EBML; refined to mkv below
  S("video/x-msvideo", "avi", "52 49 46 46 ?? ?? ?? ?? 41 56 49 20"),
  S("audio/wav", "wav", "52 49 46 46 ?? ?? ?? ?? 57 41 56 45"),
  S("audio/mpeg", "mp3", "49 44 33"),
  S("audio/mpeg", "mp3", "FF FB"),
  S("audio/mpeg", "mp3", "FF F3"),
  S("audio/mpeg", "mp3", "FF F2"),
  S("audio/aac", "aac", "FF F1"),
  S("audio/aac", "aac", "FF F9"),
  S("audio/ogg", "ogg", "4F 67 67 53"),
  S("audio/flac", "flac", "66 4C 61 43"),
  S("audio/midi", "mid", "4D 54 68 64"),
  S("audio/aiff", "aiff", "46 4F 52 4D ?? ?? ?? ?? 41 49 46 46"),
  S("audio/x-ms-wma", "wma", "30 26 B2 75 8E 66 CF 11"),
  S("video/x-flv", "flv", "46 4C 56 01"),
  S("video/mpeg", "mpg", "00 00 01 BA"),
  // documents
  S("application/pdf", "pdf", "25 50 44 46 2D"),
  S("application/postscript", "ps", "25 21 50 53"),
  S("application/rtf", "rtf", "7B 5C 72 74 66"),
  S("application/x-ole-storage", "doc", "D0 CF 11 E0 A1 B1 1A E1"),
  // legacy Office (xls/doc/ppt), refined by ext
  S("application/vnd.ms-outlook", "msg", "D0 CF 11 E0 A1 B1 1A E1 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 3E 00"),
  // archives
  S("application/zip", "zip", "50 4B 03 04"),
  S("application/zip", "zip", "50 4B 05 06"),
  S("application/zip", "zip", "50 4B 07 08"),
  S("application/gzip", "gz", "1F 8B 08"),
  S("application/x-bzip2", "bz2", "42 5A 68"),
  S("application/x-xz", "xz", "FD 37 7A 58 5A 00"),
  S("application/x-7z-compressed", "7z", "37 7A BC AF 27 1C"),
  S("application/vnd.rar", "rar", "52 61 72 21 1A 07 01 00"),
  S("application/vnd.rar", "rar", "52 61 72 21 1A 07 00"),
  S("application/x-tar", "tar", "75 73 74 61 72", 257),
  S("application/zstd", "zst", "28 B5 2F FD"),
  S("application/x-lzip", "lz", "4C 5A 49 50"),
  S("application/x-lzh", "lzh", "?? ?? 2D 6C 68", 0),
  S("application/x-compress", "z", "1F 9D"),
  S("application/x-cpio", "cpio", "30 37 30 37 30 31"),
  S("application/x-archive", "a", "21 3C 61 72 63 68 3E 0A"),
  S("application/x-rpm", "rpm", "ED AB EE DB"),
  S("application/vnd.debian.binary-package", "deb", "21 3C 61 72 63 68 3E 0A 64 65 62 69 61 6E"),
  S("application/x-iso9660-image", "iso", "43 44 30 30 31", 32769),
  S("application/x-apple-diskimage", "dmg", "78 01 73 0D 62 62 60"),
  S("application/vnd.microsoft.portable-executable", "exe", "4D 5A"),
  S("application/x-msi", "msi", "D0 CF 11 E0 A1 B1 1A E1"),
  S("application/x-cab", "cab", "4D 53 43 46 00 00 00 00"),
  // executables / binaries
  S("application/x-elf", "elf", "7F 45 4C 46"),
  S("application/x-mach-binary", "macho", "CF FA ED FE"),
  S("application/x-mach-binary", "macho", "CE FA ED FE"),
  S("application/x-mach-binary", "macho", "CA FE BA BE"),
  S("application/wasm", "wasm", "00 61 73 6D"),
  S("application/java-vm", "class", "CA FE BA BE"),
  S("application/vnd.android.dex", "dex", "64 65 78 0A"),
  // fonts
  S("font/ttf", "ttf", "00 01 00 00 00"),
  S("font/otf", "otf", "4F 54 54 4F"),
  S("font/woff", "woff", "77 4F 46 46"),
  S("font/woff2", "woff2", "77 4F 46 32"),
  S("application/vnd.ms-fontobject", "eot", "?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? ?? 4C 50", 0),
  S("font/collection", "ttc", "74 74 63 66"),
  // databases / data
  S("application/vnd.sqlite3", "sqlite", "53 51 4C 69 74 65 20 66 6F 72 6D 61 74 20 33 00"),
  S("application/vnd.apache.parquet", "parquet", "50 41 52 31"),
  S("application/x-hdf5", "h5", "89 48 44 46 0D 0A 1A 0A"),
  S("application/x-pcap", "pcap", "D4 C3 B2 A1"),
  S("application/x-pcap", "pcap", "A1 B2 C3 D4"),
  // 3d / misc
  S("model/gltf-binary", "glb", "67 6C 54 46"),
  S("model/stl", "stl", "73 6F 6C 69 64 20"),
  // ascii stl "solid " (text; also matched by text sniff)
  S("application/x-pem-file", "pem", "2D 2D 2D 2D 2D 42 45 47 49 4E"),
  S("application/pgp-encrypted", "pgp", "2D 2D 2D 2D 2D 42 45 47 49 4E 20 50 47 50"),
  S("application/x-shockwave-flash", "swf", "46 57 53"),
  S("application/x-bittorrent", "torrent", "64 38 3A 61 6E 6E 6F 75 6E 63 65"),
  S("application/x-dosexec-lnk", "lnk", "4C 00 00 00 01 14 02 00"),
  S("application/x-plist-binary", "plist", "62 70 6C 69 73 74 30 30"),
  S("application/x-git-pack", "pack", "50 41 43 4B"),
  S("application/vnd.tcpdump.pcapng", "pcapng", "0A 0D 0D 0A"),
  S("application/x-ole-storage", "doc", "0E 11 FC 0D D0 CF 11 0E"),
  S("application/vnd.adobe.flash.movie", "swf", "43 57 53"),
  S("image/x-xcf", "xcf", "67 69 6D 70 20 78 63 66"),
  S("image/vnd.dwg", "dwg", "41 43 31 30"),
  S("application/x-tar", "tar", "30 30 30 30 30 30 00", 257)
];
var compiled = SIGNATURES.map((s) => {
  const parts = s.magic.split(" ");
  const bytes = new Uint8Array(parts.map((p) => p === "??" ? 0 : parseInt(p, 16)));
  const mask = new Uint8Array(parts.map((p) => p === "??" ? 0 : 1));
  return { s, bytes, mask };
}).filter((c) => c.s.mime !== "application/vnd.ms-fontobject");
function matchAt(head, bytes, mask, offset) {
  if (head.length < offset + bytes.length) return false;
  for (let i = 0; i < bytes.length; i++) if (mask[i] && head[offset + i] !== bytes[i]) return false;
  return true;
}
function matchMagic(head) {
  for (const c of compiled) if (matchAt(head, c.bytes, c.mask, c.s.offset)) return c.s;
  return null;
}
var EXT_MIME = {
  txt: "text/plain",
  log: "text/plain",
  md: "text/markdown",
  markdown: "text/markdown",
  mdx: "text/markdown",
  json: "application/json",
  jsonc: "application/json",
  ndjson: "application/x-ndjson",
  jsonl: "application/x-ndjson",
  yaml: "application/yaml",
  yml: "application/yaml",
  toml: "application/toml",
  xml: "application/xml",
  csv: "text/csv",
  tsv: "text/tab-separated-values",
  html: "text/html",
  htm: "text/html",
  xhtml: "application/xhtml+xml",
  svg: "image/svg+xml",
  css: "text/css",
  js: "text/javascript",
  mjs: "text/javascript",
  ts: "text/typescript",
  tsx: "text/typescript",
  jsx: "text/javascript",
  ini: "text/plain",
  env: "text/plain",
  conf: "text/plain",
  cfg: "text/plain",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  avif: "image/avif",
  bmp: "image/bmp",
  ico: "image/vnd.microsoft.icon",
  tif: "image/tiff",
  tiff: "image/tiff",
  heic: "image/heic",
  heif: "image/heif",
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  ogg: "audio/ogg",
  oga: "audio/ogg",
  opus: "audio/ogg",
  flac: "audio/flac",
  wav: "audio/wav",
  aac: "audio/aac",
  mp4: "video/mp4",
  m4v: "video/mp4",
  webm: "video/webm",
  mkv: "video/x-matroska",
  mov: "video/quicktime",
  avi: "video/x-msvideo",
  pdf: "application/pdf",
  zip: "application/zip",
  tar: "application/x-tar",
  gz: "application/gzip",
  tgz: "application/gzip",
  bz2: "application/x-bzip2",
  xz: "application/x-xz",
  "7z": "application/x-7z-compressed",
  rar: "application/vnd.rar",
  docx: MIME_DOCX(),
  xlsx: MIME_XLSX(),
  pptx: MIME_PPTX(),
  doc: "application/msword",
  xls: "application/vnd.ms-excel",
  ppt: "application/vnd.ms-powerpoint",
  odt: "application/vnd.oasis.opendocument.text",
  ods: "application/vnd.oasis.opendocument.spreadsheet",
  odp: "application/vnd.oasis.opendocument.presentation",
  epub: "application/epub+zip",
  jar: "application/java-archive",
  apk: "application/vnd.android.package-archive",
  ttf: "font/ttf",
  otf: "font/otf",
  woff: "font/woff",
  woff2: "font/woff2",
  sqlite: "application/vnd.sqlite3",
  db: "application/vnd.sqlite3",
  sqlite3: "application/vnd.sqlite3",
  glb: "model/gltf-binary",
  gltf: "model/gltf+json",
  obj: "model/obj",
  stl: "model/stl",
  ply: "model/ply",
  step: "model/step",
  stp: "model/step",
  geojson: "application/geo+json",
  gpx: "application/gpx+xml",
  kml: "application/vnd.google-earth.kml+xml",
  ics: "text/calendar",
  vcf: "text/vcard",
  ipynb: "application/x-ipynb+json",
  eml: "message/rfc822",
  mbox: "application/mbox",
  cr2: "image/x-canon-cr2",
  nef: "image/x-nikon-nef",
  arw: "image/x-sony-arw",
  dng: "image/x-adobe-dng",
  orf: "image/x-olympus-orf",
  rw2: "image/x-panasonic-rw2",
  raf: "image/x-fuji-raf",
  sh: "text/x-shellscript",
  py: "text/x-python",
  rb: "text/x-ruby",
  java: "text/x-java",
  kt: "text/x-kotlin",
  c: "text/x-c",
  h: "text/x-c",
  cpp: "text/x-c++",
  go: "text/x-go",
  rs: "text/x-rust",
  sql: "text/x-sql"
};
function MIME_DOCX() {
  return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
}
function MIME_XLSX() {
  return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
}
function MIME_PPTX() {
  return "application/vnd.openxmlformats-officedocument.presentationml.presentation";
}
function extOf(name) {
  const base = name.split(/[\\/]/).pop() ?? name;
  const lower = base.toLowerCase();
  if (lower.endsWith(".tar.gz")) return "tgz";
  const i = lower.lastIndexOf(".");
  if (i <= 0) return i === 0 ? lower.slice(1) : "";
  return lower.slice(i + 1);
}
function isStepHeader(text) {
  return /^ISO-10303-21\s*;/.test(text);
}
function sniffText(head) {
  if (head.length === 0) return { isText: true, encoding: "utf-8" };
  if (head.length >= 3 && head[0] === 239 && head[1] === 187 && head[2] === 191) return { isText: true, encoding: "utf-8-bom" };
  if (head.length >= 2 && head[0] === 255 && head[1] === 254) return { isText: true, encoding: "utf-16le" };
  if (head.length >= 2 && head[0] === 254 && head[1] === 255) return { isText: true, encoding: "utf-16be" };
  let nul = 0, ctrl = 0;
  for (let i = 0; i < head.length; i++) {
    const b = head[i];
    if (b === 0) nul++;
    else if (b < 32 && b !== 9 && b !== 10 && b !== 13 && b !== 12 && b !== 27 && b !== 8) ctrl++;
  }
  if (nul > 0) return { isText: false };
  if (ctrl / head.length > 0.02) return { isText: false };
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(head, { stream: true });
    return { isText: true, encoding: "utf-8" };
  } catch {
    let high = 0;
    for (const b of head) if (b >= 128) high++;
    if (high / head.length < 0.3) return { isText: true, encoding: "windows-1252" };
    return { isText: false };
  }
}
async function peekZipEntries(src, limit = 4e3) {
  if (src.size < 22) return null;
  const tailLen = Math.min(src.size, 65557);
  const tail = await src.read(src.size - tailLen, tailLen);
  let eocd = -1;
  for (let i = tail.length - 22; i >= 0; i--) {
    if (tail[i] === 80 && tail[i + 1] === 75 && tail[i + 2] === 5 && tail[i + 3] === 6) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) return null;
  const dv = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);
  const count = dv.getUint16(eocd + 10, true);
  const cdSize = dv.getUint32(eocd + 12, true);
  const cdOff = dv.getUint32(eocd + 16, true);
  if (cdOff === 4294967295 || cdSize > 16 << 20 || cdOff + cdSize > src.size) return null;
  const cd = await src.read(cdOff, cdSize);
  const cdv = new DataView(cd.buffer, cd.byteOffset, cd.byteLength);
  const names = [];
  let p = 0;
  const dec2 = new TextDecoder();
  while (p + 46 <= cd.length && names.length < Math.min(count, limit) && cdv.getUint32(p, true) === 33639248) {
    const nl = cdv.getUint16(p + 28, true), el2 = cdv.getUint16(p + 30, true), cl = cdv.getUint16(p + 32, true);
    names.push(dec2.decode(cd.subarray(p + 46, p + 46 + nl)));
    p += 46 + nl + el2 + cl;
  }
  return names;
}
function refineZip(names, firstEntryData, extHint = "") {
  const has = (n) => names.includes(n);
  const starts = (p) => names.some((n) => n.startsWith(p));
  if (has("AndroidManifest.xml") && (has("classes.dex") || has("resources.arsc"))) return { mime: "application/vnd.android.package-archive", ext: "apk" };
  if (has("[Content_Types].xml")) {
    if (starts("word/")) return { mime: MIME_DOCX(), ext: "docx" };
    if (starts("xl/")) return { mime: MIME_XLSX(), ext: "xlsx" };
    if (starts("ppt/")) return { mime: MIME_PPTX(), ext: "pptx" };
  }
  if (has("mimetype") || firstEntryData) {
    const m = firstEntryData ?? "";
    if (m.startsWith("application/epub+zip") || has("META-INF/container.xml") && names.some((n) => /\.x?html?$/.test(n))) return { mime: "application/epub+zip", ext: "epub" };
    if (m.startsWith("application/vnd.oasis.opendocument.text")) return { mime: "application/vnd.oasis.opendocument.text", ext: "odt" };
    if (m.startsWith("application/vnd.oasis.opendocument.spreadsheet")) return { mime: "application/vnd.oasis.opendocument.spreadsheet", ext: "ods" };
    if (m.startsWith("application/vnd.oasis.opendocument.presentation")) return { mime: "application/vnd.oasis.opendocument.presentation", ext: "odp" };
  }
  if (has("content.xml") && has("META-INF/manifest.xml") && ["odt", "ods", "odp"].includes(extHint)) {
    const m = { odt: "text", ods: "spreadsheet", odp: "presentation" }[extHint];
    return { mime: `application/vnd.oasis.opendocument.${m}`, ext: extHint };
  }
  if (has("META-INF/MANIFEST.MF") || starts("META-INF/")) return { mime: "application/java-archive", ext: "jar" };
  return { mime: "application/zip", ext: "zip" };
}
var HEAD_SIZE = 64 * 1024;
async function detect(src) {
  const head = await src.read(0, HEAD_SIZE);
  const info = await detectFromHead(src, head);
  return { info, head };
}
async function detectFromHead(src, head) {
  const ext = extOf(src.name);
  const info = { name: src.name, ext, size: src.size, mimeHint: src.mimeHint, lastModified: src.lastModified, isText: false };
  let mime;
  let dext;
  const sig = matchMagic(head);
  if (sig) {
    mime = sig.mime;
    dext = sig.ext;
    if (mime === "application/zip") {
      try {
        const names = await peekZipEntries(src);
        if (names) {
          let first;
          if (names[0] === "mimetype" && head.length > 38) {
            const nl = head[26] | head[27] << 8, el2 = head[28] | head[29] << 8;
            first = new TextDecoder().decode(head.subarray(30 + nl + el2, 30 + nl + el2 + 60));
          }
          const r = refineZip(names, first, ext);
          mime = r.mime;
          dext = r.ext;
        }
      } catch {
      }
    } else if (mime === "video/webm") {
      const s = new TextDecoder("latin1").decode(head.subarray(0, 64));
      if (s.includes("matroska")) {
        mime = "video/x-matroska";
        dext = "mkv";
      }
    } else if (mime === "application/x-ole-storage") {
      const m = { doc: "application/msword", xls: "application/vnd.ms-excel", ppt: "application/vnd.ms-powerpoint", msg: "application/vnd.ms-outlook" }[ext];
      if (m) {
        mime = m;
        dext = ext;
      }
    } else if (mime === "application/java-vm" || mime === "application/x-mach-binary") {
      if (head[0] === 202 && head[4] === 0 && head[5] === 0 && head[7] < 45 && head[6] === 0) {
        mime = "application/x-mach-binary";
        dext = "macho";
      } else if (head[0] === 202) {
        mime = "application/java-vm";
        dext = "class";
      }
    } else if (mime === "image/tiff" && ["cr2", "nef", "arw", "dng", "orf", "rw2"].includes(ext)) {
      mime = EXT_MIME[ext];
      dext = ext;
    } else if (mime === "audio/mp4" || mime === "video/mp4") {
      if (ext === "m4v" || ext === "mp4") {
        mime = "video/mp4";
        dext = ext;
      }
    } else if (mime === "audio/ogg" && ext === "opus") {
      dext = "opus";
    } else if (mime === "image/x-cursor") {
      dext = "cur";
    } else if (mime === "application/vnd.microsoft.portable-executable" && ext === "dll") {
      dext = "dll";
    }
  }
  const sn = sniffText(head);
  if (sig && mime && !sn.isText) {
  } else if (sig && (mime === "model/stl" || mime === "application/x-pem-file" || mime === "application/pgp-encrypted")) {
    mime = void 0;
    dext = void 0;
  }
  if (!mime) {
    if (EXT_MIME[ext]) {
      mime = EXT_MIME[ext];
      dext = ext;
    } else if (sn.isText && head.length > 0) {
      mime = "text/plain";
      dext = "txt";
    }
  } else if (sig === null && EXT_MIME[ext]) {
    mime = EXT_MIME[ext];
  }
  info.detected = mime;
  info.detectedExt = dext;
  info.isText = sn.isText && (!sig || mime === void 0 || mime.startsWith("text/") || /json|xml|yaml|toml|svg|calendar|vcard|x-ipynb|geo|gpx|kml|javascript|x-pem|obj|stl|ply/.test(mime ?? ""));
  if (info.isText) info.encoding = sn.encoding;
  if (!mime && sn.isText) info.detected = "text/plain";
  if (info.isText && (info.detected === "text/plain" || !info.detected)) {
    const t = new TextDecoder("utf-8").decode(head.subarray(0, 512)).replace(/^\uFEFF/, "").trimStart();
    if (isStepHeader(t)) {
      info.detected = "model/step";
      info.detectedExt = ext === "stp" ? "stp" : "step";
    } else if (/^<svg[\s>]|^<\?xml[^>]*\?>\s*<svg/i.test(t)) {
      info.detected = "image/svg+xml";
      info.detectedExt = "svg";
    } else if (/^<!doctype html|^<html[\s>]/i.test(t)) {
      info.detected = "text/html";
      info.detectedExt = "html";
    } else if (/^<\?xml/i.test(t)) {
      info.detected = "application/xml";
      info.detectedExt = "xml";
    } else if (/^\s*[{[]/.test(t) && ext === "") {
      info.detected = "application/json";
      info.detectedExt = "json";
    }
  }
  return info;
}

// ../../../claude/mbaliga/fylz/viewer/src/core/registry.ts
var Registry = class {
  constructor() {
    __publicField(this, "plugins", []);
  }
  register(p) {
    if (this.plugins.some((x) => x.id === p.id)) throw new Error(`duplicate plugin id: ${p.id}`);
    this.plugins.push(p);
    return this;
  }
  all() {
    return this.plugins;
  }
  get(id) {
    return this.plugins.find((p) => p.id === id);
  }
  /**
   * Run every plugin's match(). Sorted: confidence desc, then level desc, then registration order.
   * Level 0/1 universal fallbacks (info, hex) are always present as the tail.
   */
  candidates(info, head) {
    const out = [];
    for (const plugin of this.plugins) {
      let m = null;
      try {
        m = plugin.match(info, head);
      } catch {
        m = null;
      }
      if (m && m.confidence > 0) out.push({ plugin, match: m });
    }
    const order = new Map(this.plugins.map((p, i) => [p.id, i]));
    out.sort(
      (a, b) => b.match.confidence - a.match.confidence || b.match.level - a.match.level || order.get(a.plugin.id) - order.get(b.plugin.id)
    );
    return out;
  }
  /** Best candidate that is not the pure identify panel (info is level 0). */
  best(info, head) {
    return this.candidates(info, head).find((c) => c.plugin.id !== "info") ?? null;
  }
  /**
   * "Open as…": all candidates plus Hex and Text always, deduplicated, with the primary first.
   */
  openAs(info, head) {
    const list = this.candidates(info, head).filter((c) => c.plugin.id !== "info");
    for (const id of ["text", "hex"]) {
      if (!list.some((c) => c.plugin.id === id)) {
        const plugin = this.get(id);
        if (plugin) list.push({ plugin, match: { confidence: 1e-3, level: id === "hex" ? 1 : info.isText ? plugin.maxLevel : 3, label: plugin.name } });
      }
    }
    return list;
  }
};

// ../../../claude/mbaliga/fylz/viewer/src/plugins/info/index.ts
var infoPlugin = {
  id: "info",
  name: "Info",
  maxLevel: 0,
  formats: ["all files"],
  match: () => ({ confidence: 1e-3, level: 0, label: "Properties" }),
  load: () => Promise.resolve().then(() => (init_view(), view_exports)).then((m) => m.default)
};

// ../../../claude/mbaliga/fylz/viewer/src/plugins/text/index.ts
var CODE_EXT = new Set("txt log ini env conf cfg properties gitignore editorconfig sh bash zsh fish bat cmd ps1 py rb php pl lua r jl js mjs cjs ts tsx jsx java kt kts scala groovy gradle c h cc cpp cxx hpp hh cs go rs swift m mm dart zig nim css scss sass less html htm xhtml vue svelte sql graphql gql proto tf hcl dockerfile makefile mk cmake yaml yml toml xml json jsonc ndjson csv tsv md markdown mdx rst tex bib srt vtt diff patch lock".split(" "));
var textPlugin = {
  id: "text",
  name: "Text",
  maxLevel: 5,
  sizeLimits: { edit: 20 * 1024 * 1024 },
  formats: ["txt", "log", "ini", "env", "100+ code languages"],
  match(info) {
    if (!info.isText) return null;
    const known = CODE_EXT.has(info.ext) || /^(dockerfile|makefile|readme|license)$/i.test(info.name);
    return { confidence: known ? 0.6 : 0.5, level: 5, label: "Text / code editor" };
  },
  load: () => Promise.resolve().then(() => (init_view(), view_exports)).then((m) => m.default)
};

// ../../../claude/mbaliga/fylz/viewer/src/plugins/hex/index.ts
var hexPlugin = {
  id: "hex",
  name: "Hex",
  maxLevel: 1,
  formats: ["all files (fallback)"],
  match: () => ({ confidence: 0.01, level: 1, label: "Hex dump + strings" }),
  load: () => Promise.resolve().then(() => (init_view(), view_exports)).then((m) => m.default)
};

// ../../../claude/mbaliga/fylz/viewer/src/plugins/markdown/index.ts
var markdownPlugin = {
  id: "markdown",
  name: "Markdown",
  maxLevel: 5,
  sizeLimits: { edit: 20 * 1024 * 1024 },
  formats: ["md", "markdown", "mdx"],
  match(info) {
    if (!info.isText) return null;
    if (["md", "markdown", "mdx"].includes(info.ext)) return { confidence: 0.9, level: 5, label: "Markdown editor + preview" };
    return null;
  },
  load: () => Promise.resolve().then(() => (init_view(), view_exports)).then((m) => m.default)
};

// ../../../claude/mbaliga/fylz/viewer/src/lib/kinds.ts
function kindOf(ext) {
  switch (ext) {
    case "json":
    case "geojson":
    case "ipynb":
      return "json";
    case "jsonc":
      return "jsonc";
    case "ndjson":
    case "jsonl":
      return "ndjson";
    case "yaml":
    case "yml":
      return "yaml";
    case "toml":
      return "toml";
    case "xml":
    case "xhtml":
    case "svg":
    case "gpx":
    case "kml":
    case "plist":
      return "xml";
    default:
      return null;
  }
}

// ../../../claude/mbaliga/fylz/viewer/src/plugins/json/index.ts
var jsonPlugin = {
  id: "json",
  name: "Structured data",
  maxLevel: 5,
  sizeLimits: { edit: 20 * 1024 * 1024 },
  formats: ["json", "jsonc", "ndjson", "yaml", "toml", "xml"],
  match(info) {
    if (!info.isText) return null;
    const k = kindOf(info.ext);
    if (!k) return info.detected === "application/json" ? { confidence: 0.85, level: 5, label: "JSON editor + tree" } : null;
    if (info.ext === "svg" || info.ext === "gpx" || info.ext === "kml" || info.ext === "ipynb" || info.ext === "geojson") return null;
    return { confidence: 0.9, level: 5, label: `${k.toUpperCase()} editor + tree` };
  },
  load: () => Promise.resolve().then(() => (init_view(), view_exports)).then((m) => m.default)
};

// ../../../claude/mbaliga/fylz/viewer/src/plugins/csv/index.ts
var csvPlugin = {
  id: "csv",
  name: "Table (CSV)",
  maxLevel: 4,
  sizeLimits: { view: 64 * 1024 * 1024, edit: 16 * 1024 * 1024 },
  formats: ["csv", "tsv"],
  match(info) {
    if (!info.isText) return null;
    if (info.ext === "csv" || info.ext === "tsv") return { confidence: 0.92, level: 4, label: "CSV grid" };
    return null;
  },
  load: () => Promise.resolve().then(() => (init_view(), view_exports)).then((m) => m.default)
};

// ../../../claude/mbaliga/fylz/viewer/src/plugins/image/index.ts
var EDITABLE = /* @__PURE__ */ new Set(["image/png", "image/jpeg", "image/webp"]);
var VIEWABLE = /* @__PURE__ */ new Set([...EDITABLE, "image/gif", "image/avif", "image/bmp", "image/vnd.microsoft.icon", "image/x-cursor", "image/svg+xml"]);
var imagePlugin = {
  id: "image",
  name: "Image",
  maxLevel: 4,
  sizeLimits: { view: 256 * 1024 * 1024, edit: 40 * 1024 * 1024 },
  formats: ["png", "jpg", "gif", "webp", "avif", "bmp", "ico", "svg (sandboxed)"],
  match(info) {
    const d = info.detected;
    if (!d || !VIEWABLE.has(d)) return null;
    return { confidence: 0.9, level: EDITABLE.has(d) ? 4 : 3, label: "Image viewer" };
  },
  load: () => Promise.resolve().then(() => (init_view(), view_exports)).then((m) => m.default)
};

// ../../../claude/mbaliga/fylz/viewer/src/plugins/media/index.ts
var BEST_EFFORT = /* @__PURE__ */ new Set(["video/x-matroska", "video/quicktime", "video/x-msvideo", "audio/aiff", "audio/x-ms-wma", "audio/midi", "audio/aac"]);
var mediaPlugin = {
  id: "media",
  name: "Media",
  maxLevel: 3,
  sizeLimits: { view: 512 * 1024 * 1024 },
  formats: ["mp3", "m4a", "ogg", "opus", "flac", "wav", "mp4", "webm", "mkv*", "mov*"],
  match(info) {
    const d = info.detected ?? "";
    if (!d.startsWith("audio/") && !d.startsWith("video/")) return null;
    if (d === "video/mpeg" || d === "video/x-flv") return { confidence: 0.4, level: 3, label: "Media player (best effort)" };
    return { confidence: BEST_EFFORT.has(d) ? 0.7 : 0.9, level: 3, label: BEST_EFFORT.has(d) ? "Media player (best effort)" : "Media player" };
  },
  load: () => Promise.resolve().then(() => (init_view(), view_exports)).then((m) => m.default)
};

// ../../../claude/mbaliga/fylz/viewer/src/plugins/pdf/index.ts
var pdfPlugin = {
  id: "pdf",
  name: "PDF",
  maxLevel: 4,
  sizeLimits: { view: 256 * 1024 * 1024, edit: 64 * 1024 * 1024 },
  formats: ["pdf (page ops, annotate)"],
  match(info) {
    return info.detected === "application/pdf" ? { confidence: 0.95, level: 4, label: "PDF viewer" } : null;
  },
  load: () => Promise.resolve().then(() => (init_view(), view_exports)).then((m) => m.default)
};

// ../../../claude/mbaliga/fylz/viewer/src/plugins/archive/index.ts
var ZIP_FAMILY = ["application/zip", "application/java-archive", "application/vnd.android.package-archive", "application/epub+zip"];
var NATIVE = /* @__PURE__ */ new Set(["application/zip", "application/gzip", "application/x-tar", "application/x-bzip2", "application/x-xz", "application/x-7z-compressed", "application/vnd.rar"]);
var archivePlugin = {
  id: "archive",
  name: "Archive",
  maxLevel: 4,
  sizeLimits: { edit: 128 * 1024 * 1024 },
  formats: ["zip (edit)", "tar", "gz", "tgz", "bz2", "xz", "7z", "rar"],
  match(info) {
    const d = info.detected ?? "";
    if (NATIVE.has(d)) return { confidence: 0.9, level: d === "application/zip" ? 4 : 2, label: "Archive listing" };
    if (ZIP_FAMILY.includes(d) || d.includes("openxml") || d.includes("opendocument")) return { confidence: 0.3, level: 2, label: "Archive listing" };
    return null;
  },
  load: () => Promise.resolve().then(() => (init_view(), view_exports)).then((m) => m.default)
};

// ../../../claude/mbaliga/fylz/viewer/src/plugins/docx/index.ts
var docxPlugin = {
  id: "docx",
  name: "Word document",
  maxLevel: 3,
  sizeLimits: { view: 64 * 1024 * 1024 },
  formats: ["docx"],
  match(info) {
    return info.detected?.includes("wordprocessingml.document") ? { confidence: 0.9, level: 3, label: "Document (converted to HTML)" } : null;
  },
  load: () => Promise.resolve().then(() => (init_view(), view_exports)).then((m) => m.default)
};

// ../../../claude/mbaliga/fylz/viewer/src/plugins/sheet/index.ts
var M = {
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  xls: "application/vnd.ms-excel",
  ods: "application/vnd.oasis.opendocument.spreadsheet"
};
var sheetPlugin = {
  id: "sheet",
  name: "Spreadsheet",
  maxLevel: 4,
  sizeLimits: { view: 64 * 1024 * 1024, edit: 16 * 1024 * 1024 },
  formats: ["xlsx (edit values)", "xls", "ods (edit values)"],
  match(info) {
    const d = info.detected;
    if (d === M.xlsx || d === M.ods) return { confidence: 0.9, level: 4, label: "Spreadsheet" };
    if (d === M.xls) return { confidence: 0.9, level: 3, label: "Spreadsheet (read-only)" };
    return null;
  },
  load: () => Promise.resolve().then(() => (init_view(), view_exports)).then((m) => m.default)
};

// ../../../claude/mbaliga/fylz/viewer/src/plugins/pptx/index.ts
var pptxPlugin = {
  id: "pptx",
  name: "Presentation outline",
  maxLevel: 2,
  sizeLimits: { view: 256 * 1024 * 1024 },
  formats: ["pptx", "odp"],
  match(info) {
    const d = info.detected ?? "";
    if (d.includes("presentationml.presentation") || d === "application/vnd.oasis.opendocument.presentation") return { confidence: 0.9, level: 2, label: "Slide text outline" };
    return null;
  },
  load: () => Promise.resolve().then(() => (init_view(), view_exports)).then((m) => m.default)
};

// ../../../claude/mbaliga/fylz/viewer/src/plugins/font/index.ts
var fontPlugin = {
  id: "font",
  name: "Font",
  maxLevel: 3,
  sizeLimits: { view: 64 * 1024 * 1024 },
  formats: ["ttf", "otf", "woff", "woff2"],
  match(info) {
    const d = info.detected ?? "";
    return d === "font/ttf" || d === "font/otf" || d === "font/woff" || d === "font/woff2" || d === "font/collection" ? { confidence: 0.9, level: 3, label: "Font preview" } : null;
  },
  load: () => Promise.resolve().then(() => (init_view(), view_exports)).then((m) => m.default)
};

// ../../../claude/mbaliga/fylz/viewer/src/plugins/heic/index.ts
var heicPlugin = {
  id: "heic",
  name: "HEIC / HEIF image",
  maxLevel: 3,
  sizeLimits: { view: 128 * 1024 * 1024 },
  formats: ["heic", "heif"],
  flagged: "LGPL-3.0 (libheif-js, lazy-loaded)",
  match(info) {
    return info.detected === "image/heic" || info.detected === "image/heif" ? { confidence: 0.95, level: 3, label: "Decoded with libheif (WASM)" } : null;
  },
  load: () => Promise.resolve().then(() => (init_view(), view_exports)).then((m) => m.default)
};

// ../../../claude/mbaliga/fylz/viewer/src/plugins/sqlite/index.ts
var sqlitePlugin = {
  id: "sqlite",
  name: "SQLite database",
  maxLevel: 3,
  sizeLimits: { view: 128 * 1024 * 1024 },
  formats: ["sqlite", "sqlite3", "db"],
  match(info) {
    return info.detected === "application/vnd.sqlite3" ? { confidence: 0.95, level: 3, label: "Tables, schema, read-only SQL" } : null;
  },
  load: () => Promise.resolve().then(() => (init_view(), view_exports)).then((m) => m.default)
};

// ../../../claude/mbaliga/fylz/viewer/src/plugins/epub/index.ts
var epubPlugin = {
  id: "epub",
  name: "EPUB book",
  maxLevel: 3,
  sizeLimits: { view: 256 * 1024 * 1024 },
  formats: ["epub"],
  match(info) {
    return info.detected === "application/epub+zip" ? { confidence: 0.95, level: 3, label: "Chapters + table of contents" } : null;
  },
  load: () => Promise.resolve().then(() => (init_view(), view_exports)).then((m) => m.default)
};

// ../../../claude/mbaliga/fylz/viewer/src/plugins/model3d/index.ts
var EXTS = /* @__PURE__ */ new Set(["glb", "gltf", "obj", "stl", "ply"]);
var model3dPlugin = {
  id: "model3d",
  name: "3D model",
  maxLevel: 3,
  sizeLimits: { view: 256 * 1024 * 1024 },
  formats: ["glb", "gltf", "obj", "stl", "ply"],
  match(info) {
    if (info.detected === "model/gltf-binary" || EXTS.has(info.ext)) return { confidence: 0.92, level: 3, label: "3D viewer (orbit)" };
    return null;
  },
  load: () => Promise.resolve().then(() => (init_view(), view_exports)).then((m) => m.default)
};

// ../../../claude/mbaliga/fylz/viewer/src/plugins/step/index.ts
var stepPlugin = {
  id: "step",
  name: "STEP CAD model",
  maxLevel: 3,
  sizeLimits: { view: 128 * 1024 * 1024 },
  formats: ["step", "stp"],
  flagged: "LGPL-2.1 (occt-import-js / Open CASCADE, lazy-loaded)",
  match(info) {
    return info.detected === "model/step" ? { confidence: 0.93, level: 3, label: "STEP viewer (Open CASCADE WASM)" } : null;
  },
  load: () => Promise.resolve().then(() => (init_view(), view_exports)).then((m) => m.default)
};

// ../../../claude/mbaliga/fylz/viewer/src/plugins/raw/index.ts
var RAW_EXT = /* @__PURE__ */ new Set(["cr2", "cr3", "nef", "nrw", "arw", "srf", "sr2", "dng", "orf", "rw2", "raf", "pef", "srw", "x3f", "3fr", "iiq", "erf", "mrw"]);
var rawPlugin = {
  id: "raw",
  name: "RAW photo",
  maxLevel: 3,
  sizeLimits: { view: 512 * 1024 * 1024 },
  formats: ["cr2", "nef", "arw", "dng", "orf", "rw2", "raf", "…"],
  match(info) {
    return RAW_EXT.has(info.ext) ? { confidence: 0.95, level: 3, label: "Embedded JPEG preview + EXIF" } : null;
  },
  load: () => Promise.resolve().then(() => (init_view(), view_exports)).then((m) => m.default)
};

// ../../../claude/mbaliga/fylz/viewer/src/plugins/geo/index.ts
var geoPlugin = {
  id: "geo",
  name: "Geo plot",
  maxLevel: 3,
  sizeLimits: { view: 64 * 1024 * 1024 },
  formats: ["geojson", "gpx", "kml"],
  match(info) {
    return info.isText && ["geojson", "gpx", "kml"].includes(info.ext) ? { confidence: 0.93, level: 3, label: "Offline SVG plot (no map tiles)" } : null;
  },
  load: () => Promise.resolve().then(() => (init_view(), view_exports)).then((m) => m.default)
};

// ../../../claude/mbaliga/fylz/viewer/src/plugins/cal/index.ts
var calPlugin = {
  id: "cal",
  name: "Calendar / contacts",
  maxLevel: 2,
  formats: ["ics", "vcf"],
  match(info) {
    return info.isText && ["ics", "vcf", "vcard", "ical"].includes(info.ext) ? { confidence: 0.93, level: 2, label: "Readable cards" } : null;
  },
  load: () => Promise.resolve().then(() => (init_view(), view_exports)).then((m) => m.default)
};

// ../../../claude/mbaliga/fylz/viewer/src/plugins/ipynb/index.ts
var ipynbPlugin = {
  id: "ipynb",
  name: "Jupyter notebook",
  maxLevel: 3,
  sizeLimits: { view: 64 * 1024 * 1024 },
  formats: ["ipynb"],
  match(info) {
    return info.isText && info.ext === "ipynb" ? { confidence: 0.94, level: 3, label: "Read-only cells" } : null;
  },
  load: () => Promise.resolve().then(() => (init_view(), view_exports)).then((m) => m.default)
};

// ../../../claude/mbaliga/fylz/viewer/src/plugins/mail/index.ts
var mailPlugin = {
  id: "mail",
  name: "Email",
  maxLevel: 2,
  sizeLimits: { view: 64 * 1024 * 1024 },
  formats: ["eml", "mbox"],
  match(info, head) {
    if (!info.isText) return null;
    if (info.ext === "eml" || info.ext === "mbox") return { confidence: 0.93, level: 2, label: "Headers, body, attachments" };
    const t = new TextDecoder().decode(head.subarray(0, 600));
    if (/^(From |Received:|Return-Path:|MIME-Version:|Message-ID:|Date:.*\n(From|To|Subject):)/im.test(t) && /^(From|To|Subject):/im.test(t) && /^MIME-Version:|^Message-ID:/im.test(t)) return { confidence: 0.6, level: 2, label: "Email message" };
    return null;
  },
  load: () => Promise.resolve().then(() => (init_view(), view_exports)).then((m) => m.default)
};

// ../../../claude/mbaliga/fylz/viewer/src/plugins/package/index.ts
var packagePlugin = {
  id: "package",
  name: "App package",
  maxLevel: 2,
  sizeLimits: { view: 512 * 1024 * 1024 },
  formats: ["apk", "jar"],
  match(info) {
    const d = info.detected;
    return d === "application/vnd.android.package-archive" || d === "application/java-archive" ? { confidence: 0.95, level: 2, label: "Manifest summary + contents" } : null;
  },
  load: () => Promise.resolve().then(() => (init_view(), view_exports)).then((m) => m.default)
};

// ../../../claude/mbaliga/fylz/viewer/src/plugins/index.ts
var ALL_PLUGINS = [
  infoPlugin,
  textPlugin,
  hexPlugin,
  markdownPlugin,
  jsonPlugin,
  csvPlugin,
  imagePlugin,
  mediaPlugin,
  pdfPlugin,
  archivePlugin,
  docxPlugin,
  sheetPlugin,
  pptxPlugin,
  fontPlugin,
  heicPlugin,
  sqlitePlugin,
  epubPlugin,
  model3dPlugin,
  stepPlugin,
  rawPlugin,
  geoPlugin,
  calPlugin,
  ipynbPlugin,
  mailPlugin,
  packagePlugin
];
function createRegistry() {
  const r = new Registry();
  for (const p of ALL_PLUGINS) r.register(p);
  return r;
}

// ../../../claude/mbaliga/fylz/viewer/src/core/source.ts
var BlobSource = class {
  constructor(b, name, opts = {}) {
    __publicField(this, "b", b);
    __publicField(this, "name");
    __publicField(this, "size");
    __publicField(this, "lastModified");
    __publicField(this, "mimeHint");
    this.name = name ?? b.name ?? "untitled";
    this.size = b.size;
    this.lastModified = opts.lastModified ?? b.lastModified;
    this.mimeHint = opts.mimeHint ?? (b.type || void 0);
  }
  async read(offset, length) {
    const start = Math.max(0, Math.min(offset, this.size));
    const end = Math.max(start, Math.min(offset + length, this.size));
    return new Uint8Array(await this.b.slice(start, end).arrayBuffer());
  }
  async blob() {
    return this.b;
  }
  stream() {
    return this.b.stream();
  }
};
function bytesSource(bytes, name, mimeHint) {
  return new BlobSource(new Blob([bytes]), name, { mimeHint });
}

// ../../../claude/mbaliga/fylz/viewer/src/lib/csv.ts
function detectDelimiter(text) {
  const cands = [",", "	", ";", "|"];
  const lines = [];
  let cur = "", inQ = false;
  for (let i = 0; i < text.length && lines.length < 8; i++) {
    const c = text[i];
    if (c === '"') inQ = !inQ;
    if (!inQ && c === "\n") {
      lines.push(cur);
      cur = "";
    } else cur += c;
  }
  if (cur) lines.push(cur);
  let best = ",", bestScore = -1;
  for (const d of cands) {
    const counts = lines.map((l) => {
      let n = 0, q = false;
      for (const ch of l) {
        if (ch === '"') q = !q;
        else if (ch === d && !q) n++;
      }
      return n;
    });
    if (!counts.length || counts[0] === 0) continue;
    const consistent = counts.every((c) => c === counts[0]);
    const score = counts[0] * (consistent ? 10 : 1);
    if (score > bestScore) {
      bestScore = score;
      best = d;
    }
  }
  return best;
}
function parseCsv(text, delimiter) {
  const d = delimiter ?? detectDelimiter(text);
  const rows = [];
  let row = [];
  let field = "";
  let inQ = false;
  let quotedFields = 0, totalFields = 0;
  let quotedThis = false;
  let crlf = 0, lf = 0;
  const endField = () => {
    row.push(field);
    totalFields++;
    if (quotedThis) quotedFields++;
    field = "";
    quotedThis = false;
  };
  const endRow = () => {
    endField();
    rows.push(row);
    row = [];
  };
  const n = text.length;
  for (let i = 0; i < n; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else inQ = false;
      } else field += c;
    } else if (c === '"' && field === "") {
      inQ = true;
      quotedThis = true;
    } else if (c === d) endField();
    else if (c === "\r") {
      if (text[i + 1] === "\n") {
        i++;
        crlf++;
      }
      endRow();
    } else if (c === "\n") {
      lf++;
      endRow();
    } else field += c;
  }
  const trailingNewline = n > 0 && (text[n - 1] === "\n" || text[n - 1] === "\r");
  if (field !== "" || row.length > 0 || quotedThis) endRow();
  if (rows.length === 0) rows.push([""]);
  return { rows, meta: { delimiter: d, eol: crlf > lf ? "\r\n" : "\n", quoteAll: totalFields > 0 && quotedFields === totalFields, trailingNewline } };
}
function serializeCsv(rows, meta) {
  const d = meta.delimiter;
  const q = (f) => {
    const need = meta.quoteAll || f.includes(d) || f.includes('"') || f.includes("\n") || f.includes("\r") || /^\s|\s$/.test(f) && f !== "";
    return need ? `"${f.replace(/"/g, '""')}"` : f;
  };
  const body = rows.map((r) => r.map(q).join(d)).join(meta.eol);
  return meta.trailingNewline ? body + meta.eol : body;
}

// ../../../claude/mbaliga/fylz/viewer/src/lib/format.ts
function hex(n, w = 2) {
  return n.toString(16).toUpperCase().padStart(w, "0");
}
function el(tag, props = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (k.startsWith("on") && typeof v === "function") e.addEventListener(k.slice(2).toLowerCase(), v);
    else if (v !== void 0 && v !== false) e.setAttribute(k, v === true ? "" : String(v));
  }
  for (const c of children) e.append(c);
  return e;
}

// ../../../claude/mbaliga/fylz/viewer/src/lib/vlist.ts
var MAX_PX = 8e6;
var VirtualList = class {
  constructor(parent, o) {
    __publicField(this, "o", o);
    __publicField(this, "el");
    __publicField(this, "win");
    __publicField(this, "spacer");
    __publicField(this, "rows", []);
    __publicField(this, "count");
    __publicField(this, "first", 0);
    __publicField(this, "viewH", 0);
    __publicField(this, "scaled", false);
    __publicField(this, "programmatic", false);
    __publicField(this, "raf", 0);
    __publicField(this, "ro");
    __publicField(this, "lastWindow", "");
    this.count = o.count;
    this.spacer = el("div", { class: "fv-vl-spacer" });
    this.win = el("div", { class: "fv-vl-win" });
    this.el = el("div", { class: `fv-vl ${o.className ?? ""}`, tabindex: "0", role: "list", "aria-label": o.label ?? "list" }, this.win, this.spacer);
    parent.append(this.el);
    this.el.addEventListener("scroll", () => this.onScroll(), { passive: true });
    this.el.addEventListener("wheel", (e) => this.onWheel(e), { passive: false });
    this.el.addEventListener("keydown", (e) => this.onKey(e));
    this.ro = new ResizeObserver(() => this.layout());
    this.ro.observe(this.el);
    this.layout();
  }
  get firstIndex() {
    return this.first;
  }
  get visibleCount() {
    return Math.max(1, Math.floor(this.viewH / this.o.rowHeight));
  }
  get length() {
    return this.count;
  }
  setCount(n) {
    this.count = n;
    this.layout();
    this.setFirst(Math.min(this.first, this.maxFirst()));
  }
  refresh() {
    this.draw();
  }
  destroy() {
    this.ro.disconnect();
    cancelAnimationFrame(this.raf);
    this.el.remove();
  }
  scrollToIndex(i, align = "center") {
    const vis = this.visibleCount;
    this.setFirst(align === "center" ? i - Math.floor(vis / 2) : i);
  }
  maxFirst() {
    return Math.max(0, this.count - this.visibleCount);
  }
  layout() {
    this.viewH = this.el.clientHeight;
    const total = this.count * this.o.rowHeight;
    this.scaled = total > MAX_PX;
    this.spacer.style.height = `${Math.min(total, MAX_PX)}px`;
    this.win.style.height = `${this.viewH}px`;
    this.win.style.marginBottom = `${-this.viewH}px`;
    const need = Math.ceil(this.viewH / this.o.rowHeight) + 1;
    while (this.rows.length < need) {
      const r = el("div", { class: "fv-vl-row", role: "listitem" });
      r.style.height = `${this.o.rowHeight}px`;
      this.rows.push(r);
      this.win.append(r);
    }
    while (this.rows.length > need) this.rows.pop().remove();
    this.draw();
  }
  scrollRange() {
    return Math.max(1, this.spacerHeight() - this.viewH);
  }
  spacerHeight() {
    return Math.min(this.count * this.o.rowHeight, MAX_PX);
  }
  setFirst(f) {
    this.first = Math.max(0, Math.min(Math.round(f), this.maxFirst()));
    this.programmatic = true;
    if (this.scaled) {
      const mf = this.maxFirst();
      this.el.scrollTop = mf === 0 ? 0 : this.first / mf * this.scrollRange();
    } else this.el.scrollTop = this.first * this.o.rowHeight;
    requestAnimationFrame(() => {
      this.programmatic = false;
    });
    this.draw();
  }
  onScroll() {
    if (this.programmatic) return;
    if (this.scaled) {
      const mf = this.maxFirst();
      this.first = Math.round(this.el.scrollTop / this.scrollRange() * mf);
    } else this.first = Math.min(Math.floor(this.el.scrollTop / this.o.rowHeight), this.maxFirst() + 1);
    this.scheduleDraw();
  }
  onWheel(e) {
    if (!this.scaled) return;
    e.preventDefault();
    let d = e.deltaMode === 1 ? e.deltaY : e.deltaY / this.o.rowHeight;
    if (d !== 0 && Math.abs(d) < 1) d = Math.sign(d);
    this.setFirst(this.first + Math.round(d));
  }
  onKey(e) {
    const vis = this.visibleCount;
    const t = e.target;
    if (t.tagName === "INPUT") return;
    let nf = null;
    switch (e.key) {
      case "ArrowDown":
        nf = this.first + 1;
        break;
      case "ArrowUp":
        nf = this.first - 1;
        break;
      case "PageDown":
        nf = this.first + vis - 1;
        break;
      case "PageUp":
        nf = this.first - vis + 1;
        break;
      case "Home":
        nf = 0;
        break;
      case "End":
        nf = this.maxFirst();
        break;
    }
    if (nf !== null) {
      e.preventDefault();
      this.setFirst(nf);
    }
  }
  scheduleDraw() {
    if (this.raf) return;
    this.raf = requestAnimationFrame(() => {
      this.raf = 0;
      this.draw();
    });
  }
  draw() {
    const rh = this.o.rowHeight;
    let sub = 0;
    if (!this.scaled) sub = this.el.scrollTop - this.first * rh;
    this.win.style.setProperty("--fv-sub", `${-Math.max(0, Math.min(sub, rh))}px`);
    this.rows.forEach((r, k) => {
      const i = this.first + k;
      if (i < this.count) {
        r.hidden = false;
        this.o.render(i, r);
      } else {
        r.hidden = true;
        r.replaceChildren();
      }
    });
    const last = Math.min(this.count - 1, this.first + this.rows.length - 1);
    const key = `${this.first}:${last}`;
    if (key !== this.lastWindow) {
      this.lastWindow = key;
      this.o.onWindow?.(this.first, last);
    }
  }
};

// ../../../claude/mbaliga/fylz/viewer/src/lib/grid.ts
var colName = (c) => {
  let s = "", n = c;
  do {
    s = String.fromCharCode(65 + n % 26) + s;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return s;
};
var DataGrid = class {
  constructor(o) {
    __publicField(this, "o", o);
    __publicField(this, "rows");
    __publicField(this, "cols");
    __publicField(this, "hasHeader");
    __publicField(this, "sel", null);
    __publicField(this, "el");
    __publicField(this, "header");
    __publicField(this, "list");
    __publicField(this, "widths", []);
    __publicField(this, "input", null);
    this.rows = o.rows;
    this.hasHeader = o.hasHeader;
    this.cols = 1;
    this.header = el("div", { class: "fv-grid-head" });
    const host = el("div", { class: "fv-pane" });
    this.el = el("div", { class: "fv-csv" }, this.header, host);
    o.parent.append(this.el);
    this.list = new VirtualList(host, {
      rowHeight: 24,
      count: 0,
      label: "Table rows",
      className: "fv-gridlist",
      render: (i, row) => this.renderRow(i, row)
    });
    this.list.el.addEventListener("scroll", () => {
      this.header.style.transform = `translateX(${-this.list.el.scrollLeft}px)`;
    }, { passive: true });
    this.list.el.addEventListener("click", (e) => void this.clickCell(e));
    this.header.addEventListener("click", (e) => void this.clickCell(e));
    this.list.el.addEventListener("dblclick", (e) => {
      const t = this.clickCell(e);
      if (t) this.openInput(t);
    });
    this.header.addEventListener("dblclick", (e) => {
      const t = this.clickCell(e);
      if (t && this.hasHeader) this.openInput(t);
    });
    this.list.el.addEventListener("keydown", (e) => {
      if (!this.sel || this.input) return;
      if (e.key === "Enter" || e.key === "F2") {
        const t = this.cellEl(this.sel.r, this.sel.c);
        if (t) {
          e.preventDefault();
          this.openInput(t);
        }
      } else if (e.key === "Tab") {
        e.preventDefault();
        this.select(this.sel.r, Math.max(0, Math.min(this.cols - 1, this.sel.c + (e.shiftKey ? -1 : 1))));
      }
    });
    o.signal?.addEventListener("abort", () => this.closeInput(false));
    this.relayout();
  }
  get dataStart() {
    return this.hasHeader ? 1 : 0;
  }
  total() {
    return 48 + this.widths.reduce((a, b) => a + b, 0);
  }
  computeWidths() {
    this.cols = Math.max(1, ...this.rows.slice(0, 5e3).map((r) => r.length));
    for (let c = 0; c < this.cols; c++) {
      let m = 3;
      for (let r = 0; r < Math.min(this.rows.length, 200); r++) m = Math.max(m, (this.rows[r]?.[c] ?? "").length);
      this.widths[c] = Math.max(60, Math.min(320, m * 8 + 16));
    }
    this.widths.length = this.cols;
  }
  cell(r, c, text, extra = "") {
    const s = el("span", { class: `fv-cell ${extra}`, "data-r": r, "data-c": c, text });
    s.style.width = `${this.widths[c]}px`;
    return s;
  }
  cellEl(r, c) {
    return this.el.querySelector(`.fv-cell[data-r="${r}"][data-c="${c}"]`);
  }
  renderRow(i, row) {
    const r = i + this.dataStart;
    row.style.width = `${this.total()}px`;
    const data = this.rows[r] ?? [];
    const idx = el("span", { class: "fv-cell fv-cell-idx", text: String(i + 1) });
    idx.style.width = "48px";
    const cells = [idx];
    for (let c = 0; c < this.cols; c++) cells.push(this.cell(r, c, data[c] ?? "", this.sel && this.sel.r === r && this.sel.c === c ? "fv-cell-sel" : ""));
    row.replaceChildren(...cells);
  }
  renderHeader() {
    this.header.replaceChildren();
    this.header.style.width = `${this.total()}px`;
    const corner = el("span", { class: "fv-cell fv-cell-idx", text: "#" });
    corner.style.width = "48px";
    this.header.append(corner);
    for (let c = 0; c < this.cols; c++) this.header.append(this.cell(0, c, this.hasHeader ? this.rows[0]?.[c] ?? "" : colName(c), this.hasHeader ? "fv-cell-h" : "fv-cell-h fv-muted"));
  }
  relayout() {
    this.computeWidths();
    this.list.setCount(Math.max(0, this.rows.length - this.dataStart));
    this.renderHeader();
    this.list.refresh();
  }
  setRows(rows) {
    this.rows = rows;
    this.sel = null;
    this.relayout();
  }
  setHeader(b) {
    this.hasHeader = b;
    this.relayout();
  }
  select(r, c) {
    this.sel = { r, c };
    this.el.querySelectorAll(".fv-cell-sel").forEach((n) => n.classList.remove("fv-cell-sel"));
    this.cellEl(r, c)?.classList.add("fv-cell-sel");
    this.o.onSelect?.(this.sel);
  }
  clickCell(e) {
    const t = e.target.closest(".fv-cell[data-c]");
    if (!t) return null;
    this.select(Number(t.dataset.r), Number(t.dataset.c));
    return t;
  }
  closeInput(commit) {
    if (!this.input || !this.sel) return;
    const inp = this.input;
    this.input = null;
    const { r, c } = this.sel;
    const v = inp.value;
    inp.remove();
    if (commit && (this.rows[r]?.[c] ?? "") !== v) {
      const row = this.rows[r];
      while (row.length <= c) row.push("");
      row[c] = v;
      this.relayout();
      this.o.onChange?.(r, c);
    }
    this.list.refresh();
  }
  openInput(target) {
    if (!this.o.editable || !this.sel) return;
    this.closeInput(true);
    const rect = target.getBoundingClientRect();
    const inp = el("input", { class: "fv-cell-input", type: "text", "aria-label": "Edit cell" });
    inp.value = this.rows[this.sel.r]?.[this.sel.c] ?? "";
    Object.assign(inp.style, { position: "fixed", left: `${rect.left}px`, top: `${rect.top}px`, width: `${Math.max(rect.width, 120)}px`, height: `${rect.height}px` });
    document.body.append(inp);
    this.input = inp;
    inp.focus();
    inp.select();
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        this.closeInput(true);
        this.list.el.focus();
      } else if (e.key === "Escape") {
        this.closeInput(false);
        this.list.el.focus();
      } else if (e.key === "Tab") {
        e.preventDefault();
        this.closeInput(true);
        if (this.sel) this.select(this.sel.r, Math.min(this.cols - 1, this.sel.c + 1));
        this.list.el.focus();
      }
    });
    inp.addEventListener("blur", () => this.closeInput(true));
  }
  need() {
    if (!this.sel) throw new Error("Select a cell first");
    return this.sel;
  }
  insertRow(below) {
    const at = this.sel ? below ? this.sel.r + 1 : Math.max(this.sel.r, this.dataStart) : this.rows.length;
    this.rows.splice(at, 0, new Array(this.cols).fill(""));
    this.relayout();
    this.o.onChange?.(at, null);
  }
  deleteRow() {
    const s = this.need();
    if (this.rows.length <= 1) return;
    this.rows.splice(s.r, 1);
    this.sel = { r: Math.min(s.r, this.rows.length - 1), c: s.c };
    this.relayout();
    this.o.onChange?.(s.r, null);
  }
  insertCol() {
    const s = this.need();
    this.rows.forEach((r) => {
      while (r.length < this.cols) r.push("");
      r.splice(s.c + 1, 0, "");
    });
    this.relayout();
    this.o.onChange?.(s.r, null);
  }
  deleteCol() {
    const s = this.need();
    if (this.cols <= 1) return;
    this.rows.forEach((r) => r.splice(s.c, 1));
    this.sel = { r: s.r, c: Math.min(s.c, this.cols - 2) };
    this.relayout();
    this.o.onChange?.(s.r, null);
  }
  destroy() {
    this.closeInput(false);
    this.list.destroy();
    this.el.remove();
  }
};

// ../../pages/_src/live/fylz-inflate.js
var LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
var LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
var DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
var DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
var ORD = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
var tree = (len) => {
  const c = new Uint16Array(16), o = new Uint16Array(16), s = new Uint16Array(len.length);
  for (const l of len) c[l]++;
  c[0] = 0;
  for (let i = 1; i < 16; i++) o[i] = o[i - 1] + c[i - 1];
  len.forEach((l, i) => {
    if (l) s[o[l]++] = i;
  });
  return { c, s };
};
var FL;
var FD;
function inflateSync(src, opt = {}) {
  let out = opt.out || new Uint8Array(Math.max(1024, src.length * 4)), n = 0, p = 0, bit = 0, buf = 0;
  const need = (k) => {
    if (n + k > out.length) {
      const b = new Uint8Array(Math.max(out.length * 2, n + k));
      b.set(out.subarray(0, n));
      out = b;
    }
  };
  const bits = (k) => {
    while (bit < k) {
      if (p >= src.length) throw Error("Unexpected end of compressed data");
      buf |= src[p++] << bit;
      bit += 8;
    }
    const v = buf & (1 << k) - 1;
    buf >>>= k;
    bit -= k;
    return v;
  };
  const sym = (t) => {
    let code = 0, first = 0, idx = 0;
    for (let l = 1; l < 16; l++) {
      code |= bits(1);
      const c = t.c[l];
      if (code - c < first) return t.s[idx + code - first];
      idx += c;
      first = first + c << 1;
      code <<= 1;
    }
    throw Error("Bad compressed data");
  };
  for (let last = 0; !last; ) {
    last = bits(1);
    const type = bits(2);
    if (type === 0) {
      buf = 0;
      bit = 0;
      const l = src[p] | src[p + 1] << 8;
      p += 4;
      need(l);
      out.set(src.subarray(p, p + l), n);
      n += l;
      p += l;
      continue;
    }
    if (type === 3) throw Error("Bad compressed data");
    let L, D;
    if (type === 1) {
      if (!FL) {
        const l = new Uint8Array(288).fill(8, 0, 144).fill(9, 144, 256).fill(7, 256, 280).fill(8, 280);
        FL = tree(l);
        FD = tree(new Uint8Array(30).fill(5));
      }
      L = FL;
      D = FD;
    } else {
      const hl = bits(5) + 257, hd = bits(5) + 1, hc = bits(4) + 4, cl = new Uint8Array(19);
      for (let i = 0; i < hc; i++) cl[ORD[i]] = bits(3);
      const C = tree(cl), len = new Uint8Array(hl + hd);
      for (let i = 0; i < hl + hd; ) {
        const s = sym(C);
        if (s < 16) len[i++] = s;
        else {
          const prev = s === 16 ? len[i - 1] : 0;
          let r = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7);
          while (r--) len[i++] = prev;
        }
      }
      L = tree(len.slice(0, hl));
      D = tree(len.slice(hl));
    }
    for (; ; ) {
      const s = sym(L);
      if (s < 256) {
        need(1);
        out[n++] = s;
      } else if (s === 256) break;
      else {
        const len = LB[s - 257] + bits(LX[s - 257]), d = sym(D), dist = DB[d] + bits(DX[d]);
        if (dist > n) throw Error("Bad compressed data");
        need(len);
        for (let i = 0; i < len; i++, n++) out[n] = out[n - dist];
      }
    }
  }
  return n === out.length ? out : out.slice(0, n);
}
function gunzipSync(b) {
  if (b[0] !== 31 || b[1] !== 139) throw Error("Invalid gzip data");
  const f = b[3];
  let p = 10;
  if (f & 4) p += 2 + (b[p] | b[p + 1] << 8);
  if (f & 8) while (b[p++]) ;
  if (f & 16) while (b[p++]) ;
  if (f & 2) p += 2;
  return inflateSync(b.subarray(p));
}

// ../../../claude/mbaliga/fylz/viewer/src/lib/archive.ts
var MAX_EXTRACT = 512 * 1024 * 1024;
var MAX_ENTRIES = 2e5;
var dec = new TextDecoder();
async function openZip(src) {
  if (src.size < 22) return null;
  const tailLen = Math.min(src.size, 65557);
  const tail = await src.read(src.size - tailLen, tailLen);
  let eocd = -1;
  for (let i = tail.length - 22; i >= 0; i--) if (tail[i] === 80 && tail[i + 1] === 75 && tail[i + 2] === 5 && tail[i + 3] === 6) {
    eocd = i;
    break;
  }
  if (eocd < 0) return null;
  const dv = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);
  const count = dv.getUint16(eocd + 10, true), cdSize = dv.getUint32(eocd + 12, true), cdOff = dv.getUint32(eocd + 16, true);
  if (cdOff === 4294967295 || count === 65535 || cdOff + cdSize > src.size) return null;
  const cd = await src.read(cdOff, cdSize);
  const v = new DataView(cd.buffer, cd.byteOffset, cd.byteLength);
  const entries = [];
  let p = 0;
  while (p + 46 <= cd.length && entries.length < MAX_ENTRIES && v.getUint32(p, true) === 33639248) {
    const flags = v.getUint16(p + 8, true), method = v.getUint16(p + 10, true);
    const time = v.getUint16(p + 12, true), date = v.getUint16(p + 14, true);
    const csize = v.getUint32(p + 20, true), size = v.getUint32(p + 24, true);
    const nl = v.getUint16(p + 28, true), el2 = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true);
    const off = v.getUint32(p + 42, true);
    const utf8 = (flags & 2048) !== 0;
    const nameBytes = cd.subarray(p + 46, p + 46 + nl);
    const path = utf8 ? dec.decode(nameBytes) : new TextDecoder("latin1").decode(nameBytes);
    const mtime = new Date((date >> 9 & 127) + 1980, (date >> 5 & 15) - 1, date & 31, time >> 11 & 31, time >> 5 & 63, (time & 31) * 2).getTime();
    entries.push({ path, size, packed: csize, mtime, dir: path.endsWith("/"), ref: { method, off, csize, encrypted: (flags & 1) !== 0 } });
    p += 46 + nl + el2 + cl;
  }
  return {
    kind: "zip",
    entries,
    async extract(e) {
      const r = e.ref;
      if (r.encrypted) throw new Error("This entry is encrypted");
      if (e.size > MAX_EXTRACT) throw new Error("Entry is too large to extract in the browser");
      const lh = await src.read(r.off, 30);
      const l = new DataView(lh.buffer, lh.byteOffset, 30);
      const data = await src.read(r.off + 30 + l.getUint16(26, true) + l.getUint16(28, true), r.csize);
      if (r.method === 0) return data;
      if (r.method === 8) return inflateSync(data, { out: new Uint8Array(e.size) });
      throw new Error(`Unsupported zip compression method ${r.method}`);
    },
    close() {
    }
  };
}
function octal(b) {
  if (b[0] & 128) {
    let n = 0;
    for (let i = 1; i < b.length; i++) n = n * 256 + b[i];
    return n;
  }
  const s = dec.decode(b).replace(/\0.*$/, "").trim();
  return s ? parseInt(s, 8) : 0;
}
var cstr = (b) => {
  const i = b.indexOf(0);
  return dec.decode(i < 0 ? b : b.subarray(0, i));
};
function looksLikeTar(head) {
  if (head.length < 512) return false;
  let sum = 0;
  for (let i = 0; i < 512; i++) sum += i >= 148 && i < 156 ? 32 : head[i];
  const stored = octal(head.subarray(148, 156));
  return sum === stored && stored > 0;
}
async function openTar(rd, kind = "tar") {
  const entries = [];
  let off = 0, longName = null, paxPath = null;
  while (off + 512 <= rd.size && entries.length < MAX_ENTRIES) {
    const h = await rd.read(off, 512);
    if (h.every((b) => b === 0)) break;
    const size = octal(h.subarray(124, 136));
    const type = String.fromCharCode(h[156] || 48);
    let name = cstr(h.subarray(0, 100));
    const prefix = dec.decode(h.subarray(257, 262)) === "ustar" ? cstr(h.subarray(345, 500)) : "";
    if (prefix) name = `${prefix}/${name}`;
    const dataOff = off + 512;
    const next = dataOff + Math.ceil(size / 512) * 512;
    if (type === "L") {
      longName = cstr(await rd.read(dataOff, size));
    } else if (type === "x") {
      const t = dec.decode(await rd.read(dataOff, size));
      const m = /\d+ path=([^\n]*)\n/.exec(t);
      if (m) paxPath = m[1];
    } else if (type === "g" || type === "K") {
    } else {
      const path = paxPath ?? longName ?? name;
      longName = paxPath = null;
      if (type === "0" || type === "\0" || type === "5" || type === "7") {
        entries.push({ path, size: type === "5" ? 0 : size, mtime: octal(h.subarray(136, 148)) * 1e3, dir: type === "5" || path.endsWith("/"), ref: dataOff });
      }
    }
    off = next;
  }
  return {
    kind,
    entries,
    async extract(e) {
      if (e.size > MAX_EXTRACT) throw new Error("Entry is too large to extract in the browser");
      return rd.read(e.ref, e.size);
    },
    close() {
    }
  };
}
async function openGzip(src, name) {
  if (src.size > 256 * 1024 * 1024) throw new Error("gzip file too large to unpack in the browser (limit 256 MB)");
  const raw = gunzipSync(new Uint8Array(await (await src.blob()).arrayBuffer()));
  if (looksLikeTar(raw.subarray(0, 512))) return openTar({ size: raw.length, read: async (o, n) => raw.subarray(o, o + n) }, "tar.gz");
  const inner = name.replace(/\.(gz|gzip)$/i, "") || "data";
  return { kind: "gzip", entries: [{ path: inner, size: raw.length, packed: src.size, dir: false }], extract: async () => raw, close() {
  } };
}
async function openLibarchive(src) {
  if (src.size > 512 * 1024 * 1024) throw new Error("Archive too large for the in-browser extractor (limit 512 MB)");
  const { Archive: Archive2 } = await Promise.resolve().then(() => (init_libarchive(), libarchive_exports));
  Archive2.init({ getWorker: () => new Worker(new URL("./libarchive/worker-bundle.js", document.baseURI), { type: "module" }) });
  const blob = await src.blob();
  const ar = await Archive2.open(new File([blob], src.name));
  const list = await ar.getFilesArray();
  const entries = list.slice(0, MAX_ENTRIES).map((f) => {
    const file = f.file;
    return { path: `${f.path}${file.name}`, size: file.size ?? 0, mtime: file.lastModified ? file.lastModified < 1e11 ? file.lastModified * 1e3 : file.lastModified : void 0, dir: false, ref: f.file };
  });
  return {
    kind: "libarchive",
    entries,
    async extract(e) {
      if (e.size > MAX_EXTRACT) throw new Error("Entry is too large to extract in the browser");
      const f = e.ref;
      if (!f.extract) throw new Error("Entry cannot be extracted");
      return new Uint8Array(await (await f.extract()).arrayBuffer());
    },
    close() {
      void ar.close();
    }
  };
}
async function openArchive(src, detected) {
  const head = await src.read(0, 512);
  const zipLike = detected !== void 0 && (detected === "application/zip" || detected.includes("openxml") || detected.includes("opendocument") || detected.includes("epub") || detected.includes("java-archive") || detected.includes("android.package"));
  if (zipLike) {
    const z = await openZip(src);
    if (z) return z;
  }
  if (detected === "application/gzip") return openGzip(src, src.name);
  if (detected === "application/x-tar" || looksLikeTar(head)) return openTar(src);
  return openLibarchive(src);
}

// s:yaml
var parse = () => {
  throw Error("left out");
};
var YAMLParseError = class extends Error {
};

// s:smol-toml
var parse2 = () => {
  throw Error("left out");
};
var TomlError = class extends Error {
};

// ../../../claude/mbaliga/fylz/viewer/src/lib/parsers.ts
function stripJsonc(src) {
  let out = "", i = 0, inStr = false;
  while (i < src.length) {
    const c = src[i], n = src[i + 1];
    if (inStr) {
      out += c;
      if (c === "\\") {
        out += n ?? "";
        i += 2;
        continue;
      }
      if (c === '"') inStr = false;
      i++;
      continue;
    }
    if (c === '"') {
      inStr = true;
      out += c;
      i++;
      continue;
    }
    if (c === "/" && n === "/") {
      while (i < src.length && src[i] !== "\n") {
        out += " ";
        i++;
      }
      continue;
    }
    if (c === "/" && n === "*") {
      out += "  ";
      i += 2;
      while (i < src.length && !(src[i] === "*" && src[i + 1] === "/")) {
        out += src[i] === "\n" ? "\n" : " ";
        i++;
      }
      out += "  ";
      i += 2;
      continue;
    }
    out += c;
    i++;
  }
  return out.replace(/,(\s*[}\]])/g, " $1");
}
function jsonError(e, text) {
  const msg = String(e.message);
  let from;
  const m = /position (\d+)/.exec(msg);
  if (m) from = Number(m[1]);
  else {
    const lc = /line (\d+) column (\d+)/.exec(msg);
    if (lc) {
      const lines = text.split("\n");
      from = lines.slice(0, Number(lc[1]) - 1).reduce((a, l) => a + l.length + 1, 0) + Number(lc[2]) - 1;
    }
  }
  return { message: msg, from };
}
function xmlToValue(node) {
  const obj = {};
  if (node.attributes.length) {
    const a = {};
    for (const at of Array.from(node.attributes)) a[at.name] = at.value;
    obj["@attributes"] = a;
  }
  const kids = Array.from(node.children);
  const text = Array.from(node.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent ?? "").join("").trim();
  if (!kids.length && !node.attributes.length) return text;
  for (const k of kids) {
    const v = xmlToValue(k);
    if (k.nodeName in obj) {
      const prev = obj[k.nodeName];
      obj[k.nodeName] = Array.isArray(prev) ? [...prev, v] : [prev, v];
    } else obj[k.nodeName] = v;
  }
  if (text) obj["#text"] = text;
  return obj;
}
function parseStructured(kind, text) {
  try {
    switch (kind) {
      case "json":
        return { value: JSON.parse(text) };
      case "jsonc":
        return { value: JSON.parse(stripJsonc(text)) };
      case "ndjson": {
        const out = [];
        let off = 0;
        for (const line of text.split("\n")) {
          if (line.trim()) {
            try {
              out.push(JSON.parse(line));
            } catch (e) {
              const er = jsonError(e, line);
              return { error: { message: er.message, from: off + (er.from ?? 0) } };
            }
          }
          off += line.length + 1;
        }
        return { value: out };
      }
      case "yaml":
        return { value: parse(text) };
      case "toml":
        return { value: parse2(text) };
      case "xml": {
        const doc = new DOMParser().parseFromString(text, "application/xml");
        const err = doc.querySelector("parsererror");
        if (err) return { error: { message: (err.textContent ?? "XML parse error").split("\n")[0].slice(0, 200) } };
        return { value: { [doc.documentElement.nodeName]: xmlToValue(doc.documentElement) } };
      }
    }
  } catch (e) {
    if (kind === "yaml" && e instanceof YAMLParseError) return { error: { message: e.message.split("\n")[0], from: e.pos?.[0] } };
    if (kind === "toml" && e instanceof TomlError) return { error: { message: e.message.split("\n")[0], line: e.line, col: e.column } };
    return { error: jsonError(e, text) };
  }
}

// ../../../claude/mbaliga/fylz/viewer/src/lib/textcodec.ts
var ENCODINGS = ["utf-8", "utf-8-bom", "utf-16le", "utf-16be", "windows-1252"];
function normalizeEncoding(e) {
  return ENCODINGS.includes(e ?? "") ? e : "utf-8";
}
function decode(bytes, enc) {
  switch (enc) {
    case "utf-8-bom":
      return new TextDecoder("utf-8").decode(bytes.subarray(3));
    case "utf-16le":
      return new TextDecoder("utf-16le").decode(bytes.subarray(bytes[0] === 255 ? 2 : 0));
    case "utf-16be":
      return new TextDecoder("utf-16be").decode(bytes.subarray(bytes[0] === 254 ? 2 : 0));
    case "windows-1252":
      return new TextDecoder("windows-1252").decode(bytes);
    default:
      return new TextDecoder("utf-8").decode(bytes);
  }
}
var CP1252 = {
  8364: 128,
  8218: 130,
  402: 131,
  8222: 132,
  8230: 133,
  8224: 134,
  8225: 135,
  710: 136,
  8240: 137,
  352: 138,
  8249: 139,
  338: 140,
  381: 142,
  8216: 145,
  8217: 146,
  8220: 147,
  8221: 148,
  8226: 149,
  8211: 150,
  8212: 151,
  732: 152,
  8482: 153,
  353: 154,
  8250: 155,
  339: 156,
  382: 158,
  376: 159
};
function encode(text, enc) {
  switch (enc) {
    case "utf-8-bom": {
      const b = new TextEncoder().encode(text);
      const out = new Uint8Array(b.length + 3);
      out.set([239, 187, 191]);
      out.set(b, 3);
      return out;
    }
    case "utf-16le":
    case "utf-16be": {
      const le = enc === "utf-16le";
      const out = new Uint8Array(2 + text.length * 2);
      out[0] = le ? 255 : 254;
      out[1] = le ? 254 : 255;
      const dv = new DataView(out.buffer);
      for (let i = 0; i < text.length; i++) dv.setUint16(2 + i * 2, text.charCodeAt(i), le);
      return out;
    }
    case "windows-1252": {
      const out = new Uint8Array(text.length);
      let n = 0;
      for (const ch of text) {
        const c = ch.codePointAt(0);
        out[n++] = c < 128 || c >= 160 && c < 256 ? c : CP1252[c] ?? 63;
      }
      return out.subarray(0, n);
    }
    default:
      return new TextEncoder().encode(text);
  }
}

// ../../../claude/mbaliga/fylz/viewer/src/lib/strings.ts
var newScanState = () => ({ start: -1, text: "" });
var printable = (b) => b >= 32 && b < 127 || b === 9;
function scanAscii(chunk, base, st, minLen, flush = false) {
  const out = [];
  const end = () => {
    if (st.text.length >= minLen) out.push({ offset: st.start, text: st.text, enc: "ascii" });
    st.text = "";
    st.start = -1;
  };
  for (let i = 0; i < chunk.length; i++) {
    const b = chunk[i];
    if (printable(b)) {
      if (st.start < 0) st.start = base + i;
      st.text += String.fromCharCode(b);
      if (st.text.length >= 4096) end();
    } else if (st.start >= 0) end();
  }
  if (flush) end();
  return out;
}
function scanUtf16(chunk, base, minLen) {
  const out = [];
  for (const phase of [0, 1]) {
    let start = -1, s = "";
    for (let i = phase; i + 1 < chunk.length; i += 2) {
      const lo = chunk[i], hi = chunk[i + 1];
      if (hi === 0 && printable(lo)) {
        if (start < 0) start = base + i;
        s += String.fromCharCode(lo);
      } else {
        if (s.length >= minLen) out.push({ offset: start, text: s, enc: "utf16" });
        start = -1;
        s = "";
      }
    }
    if (s.length >= minLen) out.push({ offset: start, text: s, enc: "utf16" });
  }
  return out.sort((a, b) => a.offset - b.offset);
}

// ../../../claude/mbaliga/fylz/viewer/src/plugins/hex/view.ts
var BPR = 16;
var ROW_H = 18;
var CHUNK = 1 << 20;
var MAX_STRINGS = 2e5;
var mod = {
  async mount(ctx) {
    const { file } = ctx;
    const root = el("div", { class: "fv-hex" });
    const bar = el("div", { class: "fv-toolbar2" });
    const gotoIn = el("input", { type: "text", placeholder: "Go to offset (0x…)", "aria-label": "Go to offset", class: "fv-input", size: "16" });
    const findIn = el("input", { type: "text", placeholder: "Find text or hex (e.g. 89 50 4e)", "aria-label": "Find", class: "fv-input", size: "22" });
    const findBtn = el("button", { class: "fv-btn", type: "button", text: "Find next" });
    const tabHex = el("button", { class: "fv-btn fv-btn-on", type: "button", text: "Hex", "aria-pressed": "true" });
    const tabStr = el("button", { class: "fv-btn", type: "button", text: "Strings", "aria-pressed": "false" });
    const pos = el("span", { class: "fv-muted", "data-k": "hexpos" });
    bar.append(tabHex, tabStr, gotoIn, findIn, findBtn, pos);
    const hexPane = el("div", { class: "fv-pane" });
    const strPane = el("div", { class: "fv-pane", hidden: true });
    root.append(bar, hexPane, strPane);
    ctx.container.append(root);
    const offW = file.size > 4294967295 ? 12 : 8;
    const totalRows = Math.max(1, Math.ceil(file.size / BPR));
    let cache = { start: -1, bytes: new Uint8Array(0) };
    let hl = null;
    let token = 0;
    const renderRow = (i, row) => {
      const off = i * BPR;
      const rel = off - cache.start;
      const have = cache.start >= 0 && rel >= 0 && rel < cache.bytes.length;
      const n = Math.max(0, Math.min(BPR, file.size - off));
      let hx = "", as = "";
      const hlHere = hl && off < hl.start + hl.len && off + BPR > hl.start;
      const mark = [];
      for (let k = 0; k < BPR; k++) {
        const sep = k === 8 ? "  " : " ";
        if (k < n && have && rel + k < cache.bytes.length) {
          const b = cache.bytes[rel + k];
          const h = hex(b);
          const a = b >= 32 && b < 127 ? String.fromCharCode(b) : ".";
          if (hlHere && off + k >= hl.start && off + k < hl.start + hl.len) mark.push(el("mark", { text: h }), document.createTextNode(sep));
          else mark.push(document.createTextNode(h + sep));
          as += a;
        } else {
          mark.push(document.createTextNode(k < n ? "·· " : "   ".slice(0, 2) + sep.slice(0, 1)));
          if (k < n) as += " ";
        }
      }
      void hx;
      row.replaceChildren(el("span", { class: "fv-hex-off", text: off.toString(16).toUpperCase().padStart(offW, "0") + "  " }), ...mark, el("span", { class: "fv-hex-asc", text: " " + as }));
    };
    const load = async (first, last) => {
      const my = ++token;
      const start = first * BPR;
      const len = (last - first + 1) * BPR;
      try {
        const bytes = await file.read(start, len);
        if (my !== token || ctx.signal.aborted) return;
        cache = { start, bytes };
        list.refresh();
      } catch (e) {
        ctx.host.log("warn", "hex read failed", String(e));
      }
    };
    const list = new VirtualList(hexPane, {
      rowHeight: ROW_H,
      count: totalRows,
      label: "Hex dump",
      className: "fv-hexlist",
      render: renderRow,
      onWindow: (f, l) => {
        pos.textContent = `0x${(f * BPR).toString(16).toUpperCase()} / ${file.size.toLocaleString()} bytes`;
        void load(f, l);
      }
    });
    const jump = (offset, len = 0) => {
      offset = Math.max(0, Math.min(offset, Math.max(0, file.size - 1)));
      hl = len ? { start: offset, len } : null;
      list.scrollToIndex(Math.floor(offset / BPR));
      void load(list.firstIndex, list.firstIndex + list.visibleCount + 1);
    };
    gotoIn.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      const v = gotoIn.value.trim();
      const n = /^0x/i.test(v) ? parseInt(v, 16) : /^[0-9a-f]+$/i.test(v) && /[a-f]/i.test(v) ? parseInt(v, 16) : parseInt(v, 10);
      if (Number.isFinite(n)) jump(n);
    });
    let lastHit = -1;
    const patternOf = (s) => {
      const t = s.trim();
      if (!t) return null;
      if (/^([0-9a-f]{2}\s*)+$/i.test(t) && /\s|^[0-9a-f]{2}$/i.test(t)) return new Uint8Array(t.split(/\s+/).flatMap((h) => h.match(/../g) ?? []).map((h) => parseInt(h, 16)));
      return new TextEncoder().encode(t);
    };
    const findNext = async () => {
      const pat = patternOf(findIn.value);
      if (!pat) return;
      findBtn.disabled = true;
      const from = lastHit + 1;
      const scan = async (a, b) => {
        for (let off = a; off < b; off += CHUNK) {
          if (ctx.signal.aborted) return -1;
          const buf = await file.read(off, Math.min(CHUNK + pat.length, b - off + pat.length));
          outer: for (let i = 0; i + pat.length <= buf.length && off + i < b; i++) {
            for (let j = 0; j < pat.length; j++) if (buf[i + j] !== pat[j]) continue outer;
            return off + i;
          }
        }
        return -1;
      };
      let hit = await scan(from, file.size);
      if (hit < 0 && from > 0) hit = await scan(0, Math.min(file.size, from + pat.length));
      findBtn.disabled = false;
      if (hit >= 0) {
        lastHit = hit;
        jump(hit, pat.length);
      } else pos.textContent = "no match";
    };
    findBtn.onclick = () => void findNext();
    findIn.addEventListener("keydown", (e) => {
      if (e.key === "Enter") void findNext();
    });
    findIn.addEventListener("input", () => {
      lastHit = -1;
    });
    const found = [];
    let filtered = found;
    const sBar = el("div", { class: "fv-toolbar2" });
    const sFilter = el("input", { type: "text", class: "fv-input", placeholder: "Filter strings", "aria-label": "Filter strings" });
    const sStatus = el("span", { class: "fv-muted", "data-k": "strstatus" });
    const sStop = el("button", { class: "fv-btn", type: "button", text: "Stop" });
    sBar.append(sFilter, sStatus, sStop);
    const sListHost = el("div", { class: "fv-pane" });
    strPane.append(sBar, sListHost);
    const sList = new VirtualList(sListHost, {
      rowHeight: 20,
      count: 0,
      label: "Extracted strings",
      className: "fv-strlist",
      render(i, row) {
        const s = filtered[i];
        if (!s) {
          row.textContent = "";
          return;
        }
        row.replaceChildren(
          el("span", { class: "fv-hex-off", text: s.offset.toString(16).toUpperCase().padStart(offW, "0") + " " }),
          el("span", { class: "fv-badge", text: s.enc === "ascii" ? "A" : "U" }),
          " " + s.text.slice(0, 300)
        );
        row.onclick = () => {
          setTab("hex");
          jump(s.offset, s.text.length * (s.enc === "utf16" ? 2 : 1));
        };
      }
    });
    let scanning = false;
    let scanAbort = null;
    const applyFilter = () => {
      const q = sFilter.value.toLowerCase();
      filtered = q ? found.filter((s) => s.text.toLowerCase().includes(q)) : found;
      sList.setCount(filtered.length);
      sList.refresh();
    };
    sFilter.addEventListener("input", applyFilter);
    sStop.onclick = () => scanAbort?.abort();
    const startScan = async () => {
      if (scanning || found.length) return;
      scanning = true;
      scanAbort = new AbortController();
      const sig = scanAbort.signal;
      ctx.signal.addEventListener("abort", () => scanAbort?.abort());
      const st = newScanState();
      let off = 0;
      try {
        while (off < file.size && found.length < MAX_STRINGS && !sig.aborted) {
          const buf = await file.read(off, CHUNK);
          if (!buf.length) break;
          const a = scanAscii(buf, off, st, 4, off + buf.length >= file.size);
          const u = scanUtf16(buf, off, 4);
          for (const s of [...a, ...u].sort((x, y) => x.offset - y.offset)) if (found.length < MAX_STRINGS) found.push(s);
          off += buf.length;
          sStatus.textContent = `scanning ${Math.floor(off / file.size * 100)}% · ${found.length.toLocaleString()} strings`;
          applyFilter();
          await new Promise((r) => setTimeout(r, 0));
        }
      } finally {
        scanning = false;
        sStop.hidden = true;
        sStatus.textContent = `${sig.aborted ? "stopped" : "done"} · ${found.length.toLocaleString()} strings${found.length >= MAX_STRINGS ? " (capped)" : ""}`;
      }
    };
    const setTab = (t) => {
      hexPane.hidden = t !== "hex";
      strPane.hidden = t !== "str";
      tabHex.classList.toggle("fv-btn-on", t === "hex");
      tabStr.classList.toggle("fv-btn-on", t === "str");
      tabHex.setAttribute("aria-pressed", String(t === "hex"));
      tabStr.setAttribute("aria-pressed", String(t === "str"));
      gotoIn.hidden = findIn.hidden = findBtn.hidden = t !== "hex";
      if (t === "str") {
        sList.refresh();
        void startScan();
      } else list.refresh();
    };
    tabHex.onclick = () => setTab("hex");
    tabStr.onclick = () => setTab("str");
    return {
      isDirty: () => false,
      onDirtyChange: () => {
      },
      unmount() {
        scanAbort?.abort();
        token++;
        list.destroy();
        sList.destroy();
        root.remove();
      }
    };
  }
};
var view_default2 = mod;
export {
  BlobSource,
  DataGrid,
  SIGNATURES,
  VirtualList,
  bytesSource,
  createRegistry,
  decode,
  detect,
  detectDelimiter,
  el,
  encode,
  extOf,
  view_default2 as hexView,
  kindOf,
  looksLikeTar,
  matchMagic,
  normalizeEncoding,
  openArchive,
  openZip,
  parseCsv,
  parseStructured,
  peekZipEntries,
  refineZip,
  serializeCsv,
  sniffText,
  stripJsonc
};
