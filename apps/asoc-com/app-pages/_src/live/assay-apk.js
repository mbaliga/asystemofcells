// Assay's on-device quick check, ported from LocalApkAudit.kt. Android's PackageManager did the reading there; here the
// zip directory, the binary manifest, the resource table and the signing block are read directly, by slices of the file.
import { inflateSync } from './fylz-inflate.js';

const S = {
  parse: 'This file could not be parsed as an Android APK.', large: 'The selected APK exceeds the 1 GB local inspection limit.', empty: 'The selected APK is empty.', open: 'The selected APK could not be opened.', selected: 'Selected APK', na: 'Not available',
};
const MAX_APK_BYTES = 1024 * 1024 * 1024;
/** The Android version the report is worked out for: resource choice, maxSdkVersion and the implied permissions depend on it. */
export const SDK = 35;
const P = 'android.permission.';
const BROAD = new Set(['MANAGE_EXTERNAL_STORAGE', 'REQUEST_INSTALL_PACKAGES', 'QUERY_ALL_PACKAGES', 'SYSTEM_ALERT_WINDOW', 'WRITE_SETTINGS', 'PACKAGE_USAGE_STATS'].map((x) => P + x));
// The phone asks PackageManager for each permission's protection level. This is the platform's own dangerous set.
const DANGEROUS = new Set(['READ_CONTACTS', 'WRITE_CONTACTS', 'GET_ACCOUNTS', 'READ_CALENDAR', 'WRITE_CALENDAR', 'SEND_SMS', 'RECEIVE_SMS', 'READ_SMS', 'RECEIVE_MMS', 'RECEIVE_WAP_PUSH', 'READ_CELL_BROADCASTS', 'READ_EXTERNAL_STORAGE', 'WRITE_EXTERNAL_STORAGE', 'READ_MEDIA_AUDIO', 'READ_MEDIA_VIDEO', 'READ_MEDIA_IMAGES', 'READ_MEDIA_VISUAL_USER_SELECTED', 'ACCESS_MEDIA_LOCATION', 'ACCESS_FINE_LOCATION', 'ACCESS_COARSE_LOCATION', 'ACCESS_BACKGROUND_LOCATION', 'READ_CALL_LOG', 'WRITE_CALL_LOG', 'PROCESS_OUTGOING_CALLS', 'READ_PHONE_STATE', 'READ_PHONE_NUMBERS', 'CALL_PHONE', 'USE_SIP', 'ANSWER_PHONE_CALLS', 'ACCEPT_HANDOVER', 'RECORD_AUDIO', 'ACTIVITY_RECOGNITION', 'CAMERA', 'BODY_SENSORS', 'BODY_SENSORS_BACKGROUND', 'POST_NOTIFICATIONS', 'BLUETOOTH_SCAN', 'BLUETOOTH_CONNECT', 'BLUETOOTH_ADVERTISE', 'UWB_RANGING', 'NEARBY_WIFI_DEVICES'].map((x) => P + x).concat('com.android.voicemail.permission.ADD_VOICEMAIL'));
export const isDangerous = (p) => DANGEROUS.has(p) || /^android\.permission\.health\.(READ|WRITE)_/.test(p);
// PackageManager adds permissions an older app is treated as asking for. [asked, added, only when targetSdk is below]
const COMPAT = [['POST_NOTIFICATIONS', 33], ['WRITE_EXTERNAL_STORAGE', 4], ['READ_PHONE_STATE', 4]];
const SPLIT = [
  ['WRITE_EXTERNAL_STORAGE', ['READ_EXTERNAL_STORAGE'], 1e9], ['READ_CONTACTS', ['READ_CALL_LOG'], 16], ['WRITE_CONTACTS', ['WRITE_CALL_LOG'], 16],
  ['ACCESS_FINE_LOCATION', ['ACCESS_COARSE_LOCATION'], 1e9], ['ACCESS_FINE_LOCATION', ['ACCESS_BACKGROUND_LOCATION'], 29], ['ACCESS_COARSE_LOCATION', ['ACCESS_BACKGROUND_LOCATION'], 29],
  ['READ_EXTERNAL_STORAGE', ['ACCESS_MEDIA_LOCATION'], 29], ['READ_EXTERNAL_STORAGE', ['READ_MEDIA_AUDIO', 'READ_MEDIA_VIDEO', 'READ_MEDIA_IMAGES'], 33],
  ['BLUETOOTH', ['BLUETOOTH_SCAN', 'BLUETOOTH_CONNECT', 'BLUETOOTH_ADVERTISE'], 31], ['BLUETOOTH_ADMIN', ['BLUETOOTH_SCAN', 'BLUETOOTH_CONNECT', 'BLUETOOTH_ADVERTISE'], 31], ['BODY_SENSORS', ['BODY_SENSORS_BACKGROUND'], 33],
];

const fail = (m = S.parse) => { throw Error(m); };
const read = async (f, a, b) => { try { return new Uint8Array(await f.slice(a, b).arrayBuffer()); } catch (e) { return fail(S.open); } };
const dv = (u) => new DataView(u.buffer, u.byteOffset, u.byteLength);
const u64 = (v, p) => v.getUint32(p, true) + v.getUint32(p + 4, true) * 4294967296;

/** The zip's central directory, read from the end of the file. */
export async function zipDirectory(f) {
  const n = f.size, from = Math.max(0, n - 65557), t = await read(f, from, n), v = dv(t); let e = -1;
  for (let i = t.length - 22; i >= 0; i--) if (v.getUint32(i, true) === 0x06054b50 && i + 22 + v.getUint16(i + 20, true) <= t.length) { e = i; break; }
  if (e < 0) fail();
  let count = v.getUint16(e + 10, true), size = v.getUint32(e + 12, true), off = v.getUint32(e + 16, true);
  if ((off === 0xffffffff || count === 0xffff) && e >= 20 && v.getUint32(e - 20, true) === 0x07064b50) { const z = u64(v, e - 12), r = dv(await read(f, z, z + 56)); if (r.byteLength < 56 || r.getUint32(0, true) !== 0x06064b50) fail(); count = u64(r, 32); size = u64(r, 40); off = u64(r, 48); }
  if (off + size > n) fail();
  const d = await read(f, off, off + size), w = dv(d), out = [], td = new TextDecoder();
  for (let p = 0; p + 46 <= d.length && out.length < count;) {
    if (w.getUint32(p, true) !== 0x02014b50) fail();
    const nl = w.getUint16(p + 28, true), xl = w.getUint16(p + 30, true), cl = w.getUint16(p + 32, true);
    out.push({ name: td.decode(d.subarray(p + 46, p + 46 + nl)), method: w.getUint16(p + 10, true), csize: w.getUint32(p + 20, true), size: w.getUint32(p + 24, true), at: w.getUint32(p + 42, true) });
    p += 46 + nl + xl + cl;
  }
  return { entries: out, cd: off };
}
export async function unpack(f, e, cap) {
  if (e.csize > cap || e.size > cap) return null;
  const h = dv(await read(f, e.at, e.at + 30)); if (h.byteLength < 30 || h.getUint32(0, true) !== 0x04034b50) fail();
  const a = e.at + 30 + h.getUint16(26, true) + h.getUint16(28, true), raw = await read(f, a, a + e.csize); if (e.method === 0) return raw; if (e.method !== 8) fail();
  if (typeof DecompressionStream !== 'undefined') {
    try {
      const rd = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), parts = []; let n = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; if (n > cap) { rd.cancel(); return null; } parts.push(value); }
      const o = new Uint8Array(n); let p = 0; for (const x of parts) { o.set(x, p); p += x.length; } return o;
    } catch (x) { /* an older browser without raw deflate */ }
  }
  try { return inflateSync(raw); } catch (x) { return fail(); }
}

// ---- Android's binary XML and resource table ----
function pool(v, p) {
  const n = v.getUint32(p + 8, true), utf8 = v.getUint32(p + 16, true) & 256, start = p + v.getUint32(p + 20, true), idx = p + v.getUint16(p + 2, true), u8 = new TextDecoder(), u16 = new TextDecoder('utf-16le'), memo = new Map();
  return (i) => {
    if (i < 0 || i >= n || i === 0xffffffff) return null; if (memo.has(i)) return memo.get(i);
    let q = start + v.getUint32(idx + i * 4, true), s;
    if (utf8) { const len = () => { let l = v.getUint8(q++); if (l & 128) l = (l & 127) << 8 | v.getUint8(q++); return l; }; len(); const b = len(); s = u8.decode(new Uint8Array(v.buffer, v.byteOffset + q, b)); } else { let l = v.getUint16(q, true); q += 2; if (l & 32768) { l = (l & 32767) << 16 | v.getUint16(q, true); q += 2; } s = u16.decode(new Uint8Array(v.buffer, v.byteOffset + q, l * 2)); }
    memo.set(i, s); return s;
  };
}
const ID = { 0x01010001: 'label', 0x01010003: 'name', 0x01010006: 'permission', 0x01010007: 'readPermission', 0x01010008: 'writePermission', 0x0101000e: 'enabled', 0x0101000f: 'debuggable', 0x01010010: 'exported', 0x01010202: 'targetActivity', 0x0101020c: 'minSdkVersion', 0x0101021b: 'versionCode', 0x0101021c: 'versionName', 0x01010270: 'targetSdkVersion', 0x01010271: 'maxSdkVersion', 0x01010272: 'testOnly', 0x01010280: 'allowBackup', 0x010104ec: 'usesCleartextTraffic', 0x01010576: 'versionCodeMajor' };
/** Binary XML to a tree of { tag, at: { name: {type, data, raw} }, kids }. Attributes are named by resource id first. */
export function parseAxml(u) {
  const v = dv(u); if (u.length < 8 || v.getUint16(0, true) !== 3) fail();
  let p = v.getUint16(2, true), str = () => null, ids = []; const root = { tag: '', at: {}, kids: [] }, stack = [root], end = Math.min(u.length, v.getUint32(4, true));
  while (p + 8 <= end) {
    const t = v.getUint16(p, true), hs = v.getUint16(p + 2, true), sz = v.getUint32(p + 4, true); if (sz < 8 || p + sz > u.length) fail();
    if (t === 1) str = pool(v, p);
    else if (t === 0x180) { ids = []; for (let q = p + hs; q + 4 <= p + sz; q += 4) ids.push(v.getUint32(q, true)); }
    else if (t === 0x102) {
      const b = p + hs, n = { tag: str(v.getUint32(b + 4, true)) || '', at: {}, kids: [] }, as = v.getUint16(b + 8, true), al = v.getUint16(b + 10, true) || 20, ac = v.getUint16(b + 12, true);
      for (let i = 0; i < ac; i++) { const q = b + as + i * al, ns = v.getUint32(q, true), ni = v.getUint32(q + 4, true), raw = v.getUint32(q + 8, true), id = ids[ni], nm = (id && ID[id]) || (id ? '#' + id.toString(16) : (ns === 0xffffffff ? '' : 'a:') + str(ni)); n.at[nm] = { type: v.getUint8(q + 15), data: v.getUint32(q + 16, true), raw: raw === 0xffffffff ? null : str(raw), str }; }
      stack[stack.length - 1].kids.push(n); stack.push(n);
    } else if (t === 0x103 && stack.length > 1) stack.pop();
    p += sz;
  }
  return root.kids[0] || fail();
}
/** resources.arsc, only as far as looking up plain values: the default configuration, newest Android version first. */
export function parseArsc(u) {
  const v = dv(u); if (u.length < 12 || v.getUint16(0, true) !== 2) return () => null; let str = () => null; const types = new Map();
  const walk = (p, end) => {
    while (p + 8 <= end) {
      const t = v.getUint16(p, true), hs = v.getUint16(p + 2, true), sz = v.getUint32(p + 4, true); if (sz < 8 || p + sz > end) return;
      if (t === 1) str = pool(v, p);
      else if (t === 0x200) { const pid = v.getUint32(p + 8, true); for (let q = p + hs; q + 8 <= p + sz;) { const qt = v.getUint16(q, true), qs = v.getUint32(q + 4, true); if (qs < 8) break; if (qt === 0x201) { const k = pid << 8 | v.getUint8(q + 8); if (!types.has(k)) types.set(k, []); types.get(k).push(q); } q += qs; } }
      p += sz;
    }
  };
  walk(v.getUint16(2, true), u.length);
  const entry = (q, i) => {
    const fl = v.getUint8(q + 9), n = v.getUint32(q + 12, true), hs = v.getUint16(q + 2, true), es = q + v.getUint32(q + 16, true); let o = -1;
    if (fl & 1) { for (let k = 0; k < n; k++) if (v.getUint16(q + hs + k * 4, true) === i) { o = v.getUint16(q + hs + k * 4 + 2, true) * 4; break; } } else if (i < n) { if (fl & 2) { o = v.getUint16(q + hs + i * 2, true); o = o === 0xffff ? -1 : o * 4; } else { o = v.getUint32(q + hs + i * 4, true); if (o === 0xffffffff) o = -1; } }
    if (o < 0) return null; const e = es + o, ef = v.getUint16(e + 2, true); if (ef & 8) return { type: ef >> 8, data: v.getUint32(e + 4, true), str }; if (ef & 1) return null;
    const w = e + v.getUint16(e, true); return { type: v.getUint8(w + 3), data: v.getUint32(w + 4, true), str };
  };
  const score = (q) => { const c = q + 20, n = v.getUint32(c, true), sdk = n >= 26 ? v.getUint16(c + 24, true) : 0; if (sdk > SDK) return -1; for (let k = 4; k < n; k++) if (k !== 24 && k !== 25 && v.getUint8(c + k)) return 0; return 1 + sdk; };
  return (id) => { let best = null, bs = -1; for (const q of types.get((id >>> 24) << 8 | (id >>> 16 & 255)) || []) { const s = score(q); if (s <= bs) continue; const e = entry(q, id & 0xffff); if (e) { best = e; bs = s; } } return best; };
}
export const reader = (look) => {
  const real = (a) => { for (let i = 0; a && a.type === 1 && i < 12; i++) a = look(a.data); return a && a.type !== 1 ? a : null; };
  return {
    text: (n, k) => { const a = real(n.at[k]); if (!a) return n.at[k] && n.at[k].type !== 1 ? n.at[k].raw : null; if (a.type === 3) return a.raw ?? a.str(a.data); if (a.type === 0x12) return a.data ? 'true' : 'false'; if (a.type >= 0x10 && a.type <= 0x1f) return String(a.data | 0); return a.raw ?? null; },
    bool: (n, k, d) => { const a = real(n.at[k]); if (!a) return d; if (a.type >= 0x10 && a.type <= 0x1f) return a.data !== 0; if (a.type === 3) { const s = (a.raw ?? a.str(a.data) ?? '').toLowerCase(); return s === 'true' || s === '1' ? true : s === 'false' || s === '0' ? false : d; } return d; },
    int: (n, k, d) => { const a = real(n.at[k]); if (!a) return d; if (a.type >= 0x10 && a.type <= 0x1f) return a.data >>> 0; const s = Number(a.raw ?? (a.type === 3 ? a.str(a.data) : NaN)); return Number.isInteger(s) ? s : d; },
    has: (n, k) => k in n.at,
  };
};

/** Everything the quick check needs from the manifest, with the defaults PackageManager applies. */
export function packageInfo(m, look = () => null) {
  if (m.tag !== 'manifest') fail(); const R = reader(look), pkg = R.text(m, 'package'); if (!pkg || R.text(m, 'split')) fail();
  const app = m.kids.find((k) => k.tag === 'application'); if (!app) fail();
  let min = 1, target = 0; for (const k of m.kids) if (k.tag === 'uses-sdk') { min = R.int(k, 'minSdkVersion', 1); target = R.int(k, 'targetSdkVersion', R.has(k, 'targetSdkVersion') ? SDK + 1 : min); }
  const cls = (n) => !n ? n : n[0] === '.' ? pkg + n : n.includes('.') ? n : pkg + '.' + n;
  const perms = []; const add = (p) => { if (p && !perms.includes(p)) perms.push(p); };
  for (const k of m.kids) if (k.tag === 'uses-permission' || k.tag === 'uses-permission-sdk-23' || k.tag === 'uses-permission-sdk-m') { const mx = R.int(k, 'maxSdkVersion', 0); if (mx === 0 || mx >= SDK) add(R.text(k, 'name')); }
  for (const [p, below] of COMPAT) if (target < below) add(P + p);
  for (const [p, more, below] of SPLIT) if (target < below && perms.includes(P + p)) more.forEach((x) => add(P + x));
  const appPerm = R.text(app, 'permission') || null, filters = (n) => n.kids.some((k) => k.tag === 'intent-filter'), blank = (s) => !s || !s.trim(), parts = [];
  for (const n of app.kids) {
    const kind = { activity: 'activity', 'activity-alias': 'activity', service: 'service', receiver: 'receiver', provider: 'provider' }[n.tag]; if (!kind || !R.bool(n, 'enabled', true)) continue; // PackageManager leaves disabled components out
    const own = R.text(n, 'permission'), c = { kind, name: cls(R.text(n, 'name')) };
    if (kind === 'provider') { c.exported = R.bool(n, 'exported', target < 17); const rp = R.text(n, 'readPermission') ?? own ?? appPerm, wp = R.text(n, 'writePermission') ?? own ?? appPerm; c.guarded = !(blank(rp) && blank(wp)); } else { c.exported = R.has(n, 'exported') ? R.bool(n, 'exported', false) : filters(n); c.guarded = !blank(n.tag === 'activity-alias' ? own : own ?? appPerm); } // an alias never inherits a permission
    parts.push(c);
  }
  const major = R.int(m, 'versionCodeMajor', 0), code = BigInt(major) << 32n | BigInt(R.int(m, 'versionCode', 0));
  return {
    packageName: pkg, versionName: R.text(m, 'versionName'), versionCode: code.toString(), minSdk: min, targetSdk: target, label: R.text(app, 'label') || cls(R.text(app, 'name')) || pkg, permissions: perms, components: parts,
    debuggable: R.bool(app, 'debuggable', false), testOnly: R.bool(app, 'testOnly', false), allowBackup: R.bool(app, 'allowBackup', true), cleartext: R.bool(app, 'usesCleartextTraffic', target < 28),
  };
}
/** How many certificates sign the content: v3 names one for a given Android version, v2 lists its signers, v1 has one block file each. */
export async function countSigners(f, zip) {
  if (zip.cd > 32) {
    const t = await read(f, zip.cd - 24, zip.cd), v = dv(t);
    if (new TextDecoder().decode(t.subarray(8)) === 'APK Sig Block 42') {
      const size = u64(v, 0), start = zip.cd - size - 8;
      if (start >= 0 && size < 32 * 1048576) {
        const b = await read(f, start + 8, zip.cd - 24), w = dv(b); let two = 0, three = 0;
        for (let p = 0; p + 12 <= b.length;) { const n = u64(w, p), id = w.getUint32(p + 8, true); if (n < 4 || p + 8 + n > b.length) break; if (id === 0xf05368c0 || id === 0x1b93ad61) three = 1; if (id === 0x7109871a) { let q = p + 16; const e = Math.min(p + 8 + n, q + w.getUint32(p + 12, true)); while (q + 4 <= e) { two++; q += 4 + w.getUint32(q, true); } } p += 8 + n; }
        if (three || two) return three || two;
      }
    }
  }
  return zip.entries.filter((e) => /^META-INF\/[^/]+\.(RSA|DSA|EC)$/i.test(e.name)).length;
}

// ---- SHA-256, in pieces so a large file never freezes the page ----
const K = new Uint32Array(64), H0 = new Uint32Array(8); (() => { let n = 0; for (let i = 2; n < 64; i++) { let pr = true; for (let j = 2; j * j <= i; j++) if (i % j === 0) { pr = false; break; } if (pr) { if (n < 8) H0[n] = (Math.sqrt(i) % 1) * 4294967296; K[n++] = (Math.cbrt(i) % 1) * 4294967296; } } })();
export function sha256() {
  const h = H0.slice(), W = new Int32Array(64), buf = new Uint8Array(64); let used = 0, total = 0;
  const block = (b, p) => {
    for (let i = 0; i < 16; i++, p += 4) W[i] = b[p] << 24 | b[p + 1] << 16 | b[p + 2] << 8 | b[p + 3];
    for (let i = 16; i < 64; i++) { const x = W[i - 15], y = W[i - 2]; W[i] = W[i - 16] + W[i - 7] + ((x >>> 7 | x << 25) ^ (x >>> 18 | x << 14) ^ x >>> 3) + ((y >>> 17 | y << 15) ^ (y >>> 19 | y << 13) ^ y >>> 10) | 0; }
    let a = h[0] | 0, c1 = h[1] | 0, c = h[2] | 0, d = h[3] | 0, e = h[4] | 0, f = h[5] | 0, g = h[6] | 0, k = h[7] | 0;
    for (let i = 0; i < 64; i++) { const t = k + ((e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7)) + (e & f ^ ~e & g) + K[i] + W[i] | 0, s = ((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + (a & c1 ^ a & c ^ c1 & c) | 0; k = g; g = f; f = e; e = d + t | 0; d = c; c = c1; c1 = a; a = t + s | 0; }
    h[0] += a; h[1] += c1; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += k;
  };
  return {
    update(b) { total += b.length; let p = 0; if (used) { const n = Math.min(64 - used, b.length); buf.set(b.subarray(0, n), used); used += n; p = n; if (used < 64) return; block(buf, 0); used = 0; } for (; p + 64 <= b.length; p += 64) block(b, p); if (p < b.length) { buf.set(b.subarray(p)); used = b.length - p; } },
    hex() { const n = total, pad = new Uint8Array((used < 56 ? 64 : 128) - used); pad[0] = 128; const v = dv(pad); v.setUint32(pad.length - 8, Math.floor(n / 536870912)); v.setUint32(pad.length - 4, n * 8 % 4294967296); this.update(pad); return Array.from(h, (x) => x.toString(16).padStart(8, '0')).join(''); },
  };
}
export async function hashFile(f, onePiece = 64 * 1048576) {
  if (f.size <= onePiece && globalThis.crypto && crypto.subtle) try { return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await f.arrayBuffer())), (b) => b.toString(16).padStart(2, '0')).join(''); } catch (e) { /* fall through to the piecewise one */ }
  const s = sha256(), step = 2 * 1048576; for (let p = 0; p < f.size; p += step) { s.update(await read(f, p, p + step)); await new Promise((r) => setTimeout(r)); } return s.hex();
}

const RANK = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3, INFO: 4 };
/** The rules, in the order and with the words of LocalApkAuditor.audit. */
export function rules(i, signers, native) {
  const asked = [...i.permissions].sort(), risky = asked.filter(isDangerous), broad = asked.filter((p) => BROAD.has(p)), open = i.components.filter((c) => c.exported && !c.guarded).map((c) => c.kind + ':' + c.name).sort(), out = [];
  const add = (ruleId, severity, title, message, evidence) => out.push({ ruleId: 'LOCAL-APK-' + ruleId, severity, title, message, evidence });
  if (i.debuggable) add('DEBUGGABLE', 'HIGH', 'Debugging is enabled', 'A debuggable production build can expose runtime inspection and debugging surfaces. Confirm this APK is not intended for release.', 'ApplicationInfo.FLAG_DEBUGGABLE');
  if (i.testOnly) add('TEST-ONLY', 'HIGH', 'APK is marked test-only', 'The package declares itself as test-only and should not be treated as a production release artifact.', 'ApplicationInfo.FLAG_TEST_ONLY');
  if (i.allowBackup) add('BACKUP', 'MEDIUM', 'Application backup is enabled', 'Application data may be eligible for platform backup or transfer. Confirm that sensitive data is excluded or backup is disabled.', 'ApplicationInfo.FLAG_ALLOW_BACKUP');
  if (i.cleartext) add('CLEARTEXT', 'MEDIUM', 'Cleartext traffic is allowed', 'The application permits unencrypted network traffic. Confirm that production traffic is restricted to protected transports.', 'ApplicationInfo.FLAG_USES_CLEARTEXT_TRAFFIC');
  if (open.length) add('EXPORTED-UNGUARDED', 'MEDIUM', 'Exported components need review', `${open.length} exported components do not declare a guarding permission. Some may be intentional, but each entry should be reviewed.`, open.slice(0, 12).join('\n'));
  if (broad.length) add('BROAD-PERMISSIONS', 'HIGH', 'Broad platform access requested', `The APK requests ${broad.length} broad or special-access permissions that warrant explicit product and security review.`, broad.join('\n'));
  if (risky.length) add('DANGEROUS-PERMISSIONS', 'LOW', 'Runtime-sensitive permissions requested', `The APK requests ${risky.length} dangerous permissions. Confirm that each permission is necessary, disclosed and requested in context.`, risky.slice(0, 20).join('\n'));
  if (signers === 0) add('NO-SIGNER', 'HIGH', 'No signing certificate detected', 'Assay could not find an APK signer. The file may be unsigned, malformed or packaged in an unsupported way.', 'No APK content signer was returned by PackageManager.');
  if (native > 0) add('NATIVE-CODE', 'INFO', 'Native code is present', `The APK contains ${native} native libraries. Native code is not automatically unsafe, but it requires dedicated analysis beyond manifest inspection.`, `Native shared libraries: ${native}`);
  out.sort((a, b) => RANK[a.severity] - RANK[b.severity] || (a.ruleId < b.ruleId ? -1 : a.ruleId > b.ruleId ? 1 : 0));
  return { findings: out, exported: open.length, asked };
}
export async function audit(f) {
  if (f.size > MAX_APK_BYTES) fail(S.large); if (!f.size) fail(S.empty);
  const zip = await zipDirectory(f), man = zip.entries.find((e) => e.name === 'AndroidManifest.xml'); if (!man) fail();
  const raw = await unpack(f, man, 32 * 1048576); if (!raw) fail(); let look = () => null;
  const ar = zip.entries.find((e) => e.name === 'resources.arsc'); if (ar) try { const b = await unpack(f, ar, 96 * 1048576); if (b) look = parseArsc(b); } catch (e) { /* names then fall back */ }
  let i; try { i = packageInfo(parseAxml(raw), look); } catch (e) { fail(); }
  const native = zip.entries.filter((e) => !e.name.endsWith('/') && e.name.startsWith('lib/') && e.name.endsWith('.so')).length, signers = await countSigners(f, zip), r = rules(i, signers, native);
  return { displayName: (f.name || '').trim() || S.selected, appLabel: i.label, packageName: i.packageName, versionName: i.versionName ?? S.na, versionCode: i.versionCode, minSdk: i.minSdk, targetSdk: i.targetSdk, apkBytes: f.size, sha256: await hashFile(f), signerCount: signers, requestedPermissions: r.asked, exportedComponentCount: r.exported, nativeLibraryCount: native, findings: r.findings, info: i };
}
