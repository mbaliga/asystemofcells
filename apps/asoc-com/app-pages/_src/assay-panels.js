// What is cut into the plate. Pure layout: every function returns a display list in plate coordinates.
import { width } from './assay-plate.js';
import { findings as SOURCE } from './live/assay-core.js';
import { reader, isDangerous } from './live/assay-apk.js';

const T = (t, x, y, s, o = {}) => ({ t, x, y, s, ...o });
const fit = (t, max, size, w, k, min = 12) => { const n = width(t, size, w, k); return n <= max ? size : Math.max(min, size * max / n); };
/** Shortens the middle of a line until it fits. */
const clip = (t, max, size, w, k) => { if (width(t, size, w, k) <= max) return t; let a = Math.ceil(t.length * .6), b = Math.floor(t.length * .3); while (a > 6 && width(t.slice(0, a) + '\u2026' + t.slice(-b), size, w, k) > max) { a--; if (b > 6) b--; } return t.slice(0, a) + '\u2026' + t.slice(-b); };
const wrap = (words, size, max, w, k) => { const out = []; let l = ''; words.forEach((x) => { const n = l ? l + ' ' + x : x; if (l && width(n, size, w, k) > max) { out.push(l); l = x; } else l = n; }); if (l) out.push(l); return out; };

export function hero(m) {
  const { W, P, N, zone } = m, words = 'Find out what your app is made of.'.split(' '), max = W - 2 * P, room = zone('top') - (N ? 76 : 84); let s = N ? 120 : 260, lines;
  for (; s > 28; s -= 2) { lines = wrap(words, s, max, 620, 'condensed'); if (lines.length * s * .92 <= room && lines.every((l) => width(l, s, 620, 'condensed') <= max) && (N ? lines.length >= 3 : lines.length <= 3)) break; }
  const top = (N ? 72 : 80) + (room - lines.length * s * .92) * .42; return { h: m.H, list: lines.map((l, i) => T(l, P - s * .04, top + s * (.78 + i * .92), s, { w: 620, v: [.92, 1, 0] })) };
}

const kb = (n) => n.toLocaleString('en-US') + ' bytes';
export function file(m, r) {
  const { W, P, N, zone } = m, list = [], cols = N ? 8 : W < 1000 ? 16 : 16, rows = 64 / cols, max = W - 2 * P, y1 = zone('file');
  const facts = [['File', r.displayName], ['Package', r.packageName], ['Version', `${r.versionName} (${r.versionCode})`], ['SDK range', `min ${r.minSdk}, target ${r.targetSdk}`], ['Size', kb(r.apkBytes)], ['Signed by', r.signerCount ? `${r.signerCount} certificate${r.signerCount === 1 ? '' : 's'}` : 'nobody']];
  const fs = N ? 16 : Math.min(21, W * .0145), fl = fs * 1.42, fc = N ? 1 : 3, frows = N ? facts.length : 2, fh = N ? frows * fl : 2 * (fl * 2 + 6), room = y1 - 72 - fh - (N ? 18 : 34), cw = max / cols, s = Math.min(room / rows / (N ? .98 : .94), cw * (N ? 1.62 : 1.5)), lh = Math.min(room / rows, s * 1.02);
  let y = 72 + s * .74; for (let i = 0; i < 64; i++) { const cx = P + (i % cols) * cw; list.push(T(r.sha256[i], cx, y + Math.floor(i / cols) * lh, s, { w: 560, k: 'condensed', v: [.95, .95, .02 + i / 64 * .9] })); }
  y = 72 + rows * lh + (N ? 18 : 30) + fs;
  facts.forEach(([a, b], i) => { if (N) { list.push(T(a, P, y + i * fl, fs, { v: [.62, .3, .94] })); const x = P + 84; list.push(T(clip(b, W - P - x, fs, 560, 'condensed'), x, y + i * fl, fs, { w: 560, v: [1, .4, .94] })); } else { const c = i % fc, q = Math.floor(i / fc), x = P + c * max / fc; list.push(T(a, x, y + q * (fl * 2 + 10), fs * .86, { v: [.62, .3, .94] })); list.push(T(clip(b, max / fc - 24, fs * 1.12, 560, 'condensed'), x, y + q * (fl * 2 + 10) + fl, fs * 1.12, { w: 560, v: [1, .45, .94] })); } });
  return { h: m.H, list };
}

/** The manifest, written out again from the binary one inside the file, with the lines each finding points at. */
export function manifest(tree, look, r) {
  const R = reader(look), out = [], app = tree.kids.find((k) => k.tag === 'application'), i = r.info, hot = (k) => r.findings.some((f) => f.ruleId === 'LOCAL-APK-' + k) ? k : null, add = (d, t, k) => out.push({ d, t, k: k || null }), q = (n, k, a, d, tail = '', hk) => { if (R.has(n, k)) add(d, `android:${a || k}="${R.text(n, k)}"${tail}`, hk); };
  add(0, '<manifest'); add(1, `package="${r.packageName}"`); q(tree, 'versionCode', 0, 1); q(tree, 'versionName', 0, 1, '>');
  add(1, `<uses-sdk android:minSdkVersion="${r.minSdk}"`); add(2, `android:targetSdkVersion="${r.targetSdk}" />`);
  const broad = (r.findings.find((f) => f.ruleId.endsWith('BROAD-PERMISSIONS')) || { evidence: '' }).evidence.split('\n'); let quiet = 0;
  i.permissions.forEach((p) => { const k = broad.includes(p) ? hot('BROAD-PERMISSIONS') : isDangerous(p) ? hot('DANGEROUS-PERMISSIONS') : null; if (!k && ++quiet > 4) return; add(1, '<uses-permission'); add(2, `android:name="${p}" />`, k); }); if (quiet > 4) add(1, `<!-- ${quiet - 4} more permission${quiet === 5 ? '' : 's'}, nothing to report -->`);
  add(1, '<application'); add(2, `android:label="${r.appLabel}"`);
  const flag = (k, a, on, h) => { if (R.has(app, k)) add(2, `android:${a}="${on}"`, on && hot(h)); else if (on) add(2, `<!-- ${a} is not set, so it is on -->`, hot(h)); };
  flag('debuggable', 'debuggable', i.debuggable, 'DEBUGGABLE'); flag('testOnly', 'testOnly', i.testOnly, 'TEST-ONLY'); flag('allowBackup', 'allowBackup', i.allowBackup, 'BACKUP'); flag('usesCleartextTraffic', 'usesCleartextTraffic', i.cleartext, 'CLEARTEXT'); if (out[out.length - 1].t.startsWith('<!--')) add(1, '>'); else out[out.length - 1].t += '>';
  const open = i.components.filter((c) => c.exported && !c.guarded), rest = i.components.length - open.length, short = (n) => n && n.startsWith(r.packageName + '.') ? n.slice(r.packageName.length) : n;
  open.slice(0, 5).forEach((c) => { add(2, '<' + c.kind); add(3, `android:name="${short(c.name)}"`); add(3, 'android:exported="true" />', hot('EXPORTED-UNGUARDED')); }); if (open.length > 5) add(2, `<!-- ${open.length - 5} more open parts -->`); if (rest) add(2, `<!-- ${rest} more part${rest === 1 ? '' : 's'}, closed or guarded -->`);
  add(1, '</application>'); add(0, '</manifest>'); add(0, '');
  if (r.nativeLibraryCount) add(0, `lib/ holds ${r.nativeLibraryCount} native librar${r.nativeLibraryCount === 1 ? 'y' : 'ies'}`, hot('NATIVE-CODE')); add(0, r.signerCount ? `Signed with ${r.signerCount} certificate${r.signerCount === 1 ? '' : 's'}` : 'Signed by nobody', hot('NO-SIGNER')); return out;
}
/** One step per finding, in the order its line comes up. */
export function steps(lines, r) { const at = (f) => { const k = f.ruleId.slice(10), l = lines.findIndex((x) => x.k === k); return l < 0 ? 0 : l; }; return r.findings.map((f) => ({ f, k: f.ruleId.slice(10), at: at(f) })).sort((a, b) => a.at - b.at); }

function code(m, lines, y0, o = {}) {
  const { W, P, N } = m, max = W - 2 * P, ind = N ? .5 : .95, want = o.size || (N ? 21 : Math.min(68, W * .036)), long = lines.map((l) => width(l.t, 100, 500, 'condensed') / 100 + l.d * ind), lim = [...long].sort((a, b) => a - b)[Math.max(0, Math.floor(long.length * .97) - (long.length > 40 ? 1 : 0))] || 1, s = Math.min(want, Math.max(N ? 15 : 20, max / lim)), lh = s * (N ? 1.5 : 1.56), list = [], pos = [];
  lines.forEach((l, i) => { const x = P + l.d * ind * s, y = y0 + i * lh, t = clip(l.t, W - P - x, s, 500, 'condensed'); if (t) list.push(T(t, x, y, s, { w: 500, v: [.9, .7, 0] })); pos.push({ x0: x, x1: x + (t ? width(t, s, 500, 'condensed') : 0), y: y - s * .34 }); }); return { list, pos, s, lh, end: y0 + lines.length * lh };
}
export function lines(m, list) { const c = code(m, list, 0), pad = 74 + c.s, d = c.list.map((o) => ({ ...o, y: o.y + pad })); return { end: c.end + pad, list: d, pos: c.pos.map((p) => ({ ...p, y: p.y + pad })), s: c.s }; }

const SRC = [[0, '// DELIBERATELY VULNERABLE: hardcoded API'], [0, '// credential (fake value, not a real service key).'], [0, 'private static final String API_KEY ='], [1, '"', 14], [0, ''], [0, 'WebView view = new WebView(this);'], [0, '// DELIBERATELY VULNERABLE: JavaScript enabled'], [0, '// plus a native bridge on untrusted content.'], [0, 'view.getSettings()'], [1, '.setJavaScriptEnabled(true);', 21], [0, 'view.addJavascriptInterface('], [1, 'new Bridge(), "native");', 22], [0, 'view.loadUrl("http://example.invalid/?key=" + API_KEY);'], [0, 'setContentView(view);']];
const WIDE = [[0, '// DELIBERATELY VULNERABLE: hardcoded API credential (fake value, not a real service key).'], [0, 'private static final String API_KEY = "', 14], [0, ''], [0, 'WebView view = new WebView(this);'], [0, '// DELIBERATELY VULNERABLE: JavaScript enabled plus a native bridge on untrusted content.'], [0, 'view.getSettings().setJavaScriptEnabled(true);', 21], [0, 'view.addJavascriptInterface(new Bridge(), "native");', 22], [0, 'view.loadUrl("http://example.invalid/?key=" + API_KEY);']];
export function key(m) {
  const { H, P, N, zone, W } = m, z = zone('key') - 74, at = m.N ? [3, 9, 11] : [1, 5, 6], rows = (m.N ? SRC : WIDE).map(([d, t, k]) => ({ d, t, k })), c0 = code(m, rows, 0, N ? {} : { size: W * .03 }), k = Math.min(1, z / (rows.length * c0.lh)), c = k < 1 && !N ? code(m, rows, 0, { size: Math.max(19, c0.s * k) }) : c0, y0 = 74 + c.s, list = c.list.map((o) => ({ ...o, y: o.y + y0 })), pos = c.pos.map((p) => ({ ...p, y: p.y + y0 }));
  // the key itself has been ground off
  const r = pos[at[0]], gx = r.x1 + c.s * .12, gw = Math.min(W - P - gx - c.s * .6, c.s * 14), g0 = r.y - c.s * .52, g1 = r.y + c.s * .5; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  list.push({ p: [[[gx, g0], [gx + gw, g0 + c.s * .06], [gx + gw - c.s * .05, g1], [gx + c.s * .05, g1 - c.s * .04]]], v: [.2, .62, 0] }); for (let i = 0; i < 90; i++) { const x = gx + rnd() * gw * .98, a = rnd() * c.s * .5, up = rnd(); list.push({ p: [[[Math.min(gx + gw, x + a), g0 + up * c.s * .5], [x, g0 + (up * .5 + .5) * c.s]]], open: 1, lw: .7 + rnd() * 1.3, v: [.1 + rnd() * .35, .3 + rnd() * .6, 0] }); }
  list.push(T('";', gx + gw + c.s * .1, r.y + c.s * .34, c.s, { v: [.9, .7, 0] })); pos[at[0]] = { ...r, x1: gx + gw }; return { list, pos, at, s: c.s, end: y0 + rows.length * c.lh, H, zone };
}

/** The 64 entries OSV-Scanner reported for one library, as they stand in Assay's own sample report. */
export const OLD = SOURCE.filter((f) => f.scanner === 'OSV-Scanner').map((f) => ({ id: f.ruleId, sev: f.severity, lib: (/'[^']*:([\w-]+)@([\d.]+)'/.exec(f.message) || []).slice(1).join(' ') }));
export function old(m) {
  const { W, P, N, zone } = m, max = W - 2 * P, z0 = N ? 74 : 84, z1 = zone('old') - (N ? 8 : 20), cols = N ? 3 : W < 1000 ? 5 : 8, rows = Math.ceil(64 / cols), cw = max / cols, lh = Math.min((z1 - z0) / rows, N ? 24 : 84), list = [], spots = [], s = Math.min(lh * (N ? .84 : .7), (cw - (N ? 8 : 20)) / width('CVE-2020-36189', 1, 600, 'condensed'));
  const L = { SEV1: 1, SEV2: .55, SEV3: .3 }; OLD.forEach((o, i) => { const x = P + (i % cols) * cw, y = z0 + Math.floor(i / cols) * lh + s; list.push(T(o.id, x, y, s, { w: { SEV1: 700, SEV2: 560, SEV3: 440 }[o.sev], v: [1, L[o.sev], .02 + ((i * 37) % 64) / 64 * .9] })); spots.push([x - 4, y - lh + (lh - s) * .5, cw, lh, o]); }); return { h: m.H, list, spots };
}

// ---- the four marks: one for each rung of the app's own ladder ----
const arc = (cx, cy, rx, ry, a, b, n = 30) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)]; }), TAU = Math.PI * 2;
const outline = [(x, y, r) => { const c = r * .3, w = r * .84; return [[x - w + c, y - r * .84], [x + w - c, y - r * .84], [x + w, y - r * .84 + c], [x + w, y + r * .84 - c], [x + w - c, y + r * .84], [x - w + c, y + r * .84], [x - w, y + r * .84 - c], [x - w, y - r * .84 + c]]; }, (x, y, r) => arc(x, y, r, r * .74, 0, TAU, 60), (x, y, r) => arc(x, y, r * .94, r * .94, 0, TAU, 60), (x, y, r) => [[x, y - r * 1.02], [x + r * .98, y], [x, y + r * 1.02], [x - r * .98, y]]];
const figure = [(x, y, r) => [[[x - r * .42, y - r * .3], [x + r * .42, y - r * .3]], [[x - r * .42, y + r * .3], [x + r * .42, y + r * .3]], [[x, y - r * .06], [x, y + r * .62]]], (x, y, r) => [[[x - r * .62, y - r * .22], [x - r * .18, y + r * .22]], [[x - r * .18, y - r * .22], [x - r * .62, y + r * .22]], [[x + r * .16, y + r * .04], [x + r * .34, y + r * .24], [x + r * .66, y - r * .22]]],
  (x, y, r) => [[.13, .30, .44], [.29, .52, .20], [.45, .40, .56], [.61, .30, .28]].map(([q, a, b]) => { const w = r * q, h = r * q * 1.02, top = y - r * .06; return [...Array.from({ length: 7 }, (_, i) => { const t = 1 - i / 6; return [x - w * (1 + .10 * t * t) , top + r * a * t]; }), ...arc(x, top, w, h, Math.PI, TAU, 26), ...Array.from({ length: 7 }, (_, i) => { const t = i / 6; return [x + w * (1 - .16 * t * t), top + r * b * t]; })]; }).concat([[[x, y + r * .02], [x + r * .01, y + r * .3], [x - r * .05, y + r * .56]]]), (x, y, r) => [[[x - r * .4, y], [x + r * .4, y]], [[x + r * .1, y - r * .3], [x + r * .42, y], [x + r * .1, y + r * .3]]]];
export function mark(i, x, y, r, struck) {
  const o = outline[i](x, y, r), f = figure[i](x, y, r), l = []; if (!struck) return [{ p: [outline[i](x, y, r * 1.0)], lw: Math.max(1, r * .022), v: [.55, .35, 0] }];
  l.push({ p: [o], v: [.2, 1, 0] }); f.forEach((p) => l.push({ p: [p], open: 1, lw: r * (i === 2 ? .075 : .15), v: [0, .12, 0] })); return l;
}
export function proof(m) {
  const { W, P, N, zone } = m, z0 = N ? 76 : 84, z1 = zone('proof'), max = W - 2 * P, ls = N ? 17 : Math.min(26, Math.max(18, W * .0165)), names = ['Fix proposed', 'Proof passed', 'Approved by a person', 'Applied'], list = [], at = [];
  const cw = N ? max / 2 : max / 4, ch = N ? (z1 - z0) / 2 : z1 - z0, r = Math.min(cw * .43, (ch - ls * 2.4) / 2, N ? 92 : Math.max(150, W * .1));
  names.forEach((t, i) => { const x = N ? P + cw * (i % 2 + .5) : P + r + i * (max - 2 * r) / 3, y = N ? z0 + ch * Math.floor(i / 2) + (ch - ls * 2) / 2 : z0 + (ch - ls * 2.2) * .5; at.push([x, y, r]); list.push(...mark(i, x, y, r, i < 3)); if (i === 2) list.push({ p: [arc(x, y, r * 1.06, r * 1.06, 0, TAU, 80)], lw: Math.max(1, r * .018), v: [.5, .3, 0] }); list.push(T(t, x, y + r + ls * 1.5, ls, { a: 'center', v: [.88, .5, 0] })); }); return { h: m.H, list, at, r };
}

/** The lines that glowed, alone, with what a correction makes of them. */
const FIX = { DEBUGGABLE: 1, 'TEST-ONLY': 1, BACKUP: 1, CLEARTEXT: 1, 'NO-SIGNER': 1 };
export function again(m, st, L, done) {
  const { zone } = m, rows = st.slice(0, 5).map((s) => { const l = L[s.at]; let t = l.t.replace(/>$/, '').replace(/ \/$/, ''); if (done.includes(s.k)) t = s.k === 'NO-SIGNER' ? 'Signed with 1 certificate' : t.startsWith('<!--') ? 'android:' + t.split(' ')[1] + '="false"' : t.replace('"true"', '"false"'); return { d: 0, t }; }); if (!rows.length) rows.push({ d: 0, t: 'Nothing on this plate glows' });
  const z = zone('again') - 80, c = code(m, rows, 0, { size: Math.min(m.N ? 24 : m.W * .042, z / rows.length / 1.62) }), lh = Math.min(z / rows.length, c.s * (m.N ? 2.5 : 1.9)), y0 = 80 + (z - rows.length * lh) / 2 + lh * .62; return { h: m.H, list: c.list.map((o, i) => ({ ...o, y: y0 + i * lh })), pos: c.pos.map((p, i) => ({ ...p, y: y0 + i * lh - c.s * .34 })), fs: c.s, keys: st.slice(0, 5).map((s) => s.k) };
}
export const fixable = (k) => !!FIX[k];

export const CHECKS = [['DEBUGGABLE', 'Debugging'], ['TEST-ONLY', 'Test build'], ['BACKUP', 'Backup'], ['CLEARTEXT', 'Unencrypted traffic'], ['EXPORTED-UNGUARDED', 'Open parts'], ['BROAD-PERMISSIONS', 'Broad access'], ['DANGEROUS-PERMISSIONS', 'Sensitive permissions'], ['NO-SIGNER', 'Signature'], ['NATIVE-CODE', 'Native code']];
export function report(m, r) {
  const { W, P, zone } = m, N = m.N || m.H > W, q0 = m.N ? 1 : 1.75, z0 = 74, z1 = zone('report') - (N ? 4 : 10), max = W - 2 * P, list = [], hs = fit(r.appLabel, max * (N ? 1 : .62), N ? 44 * q0 : Math.min(150, (z1 - z0) * .26), 640, 'condensed', 20), sub = N ? 15 * q0 : Math.max(20, W * .0135);
  let y = z0 + hs * .78; list.push(T(clip(r.appLabel, max, hs, 640, 'condensed'), P - hs * .03, y, hs, { w: 640, v: [.95, .95, 0] })); y += hs * .24 + sub * 1.05; list.push(T(clip(`${r.packageName}  ${r.versionName}`, max, sub, 500, 'condensed'), P, y, sub, { v: [.75, .4, 0] })); const h2 = r.sha256.match(/.{32}/g), ss = Math.min(sub, sub * max / width(h2[0], sub, 500, 'condensed')); (N ? h2 : [r.sha256]).forEach((t) => { y += ss * 1.3; list.push(T(t, P, y, N ? ss : ss, { v: [.6, .3, 0] })); });
  y += N ? 14 : 30; const cols = N ? 1 : 3, rows = Math.ceil(9 / cols), lh = Math.min((z1 - y) / rows, N ? 27 * q0 : Math.max(62, W * .046)), fs = Math.min(lh * .72, N ? 18 * q0 : Math.max(27, W * .02)), cw = max / cols, F = Object.fromEntries(r.findings.map((f) => [f.ruleId.slice(10), f]));
  CHECKS.forEach(([k, t], i) => { const c = N ? 0 : Math.floor(i / rows), q = N ? i : i % rows, x = P + c * cw, by = y + (q + .72) * lh, f = F[k], g = fs * .36, cy = by - fs * .34, cx = x + g + 1; if (f) { const o = { HIGH: [[cx, cy - g], [cx + g, cy], [cx, cy + g], [cx - g, cy]], MEDIUM: [[cx, cy - g], [cx + g, cy + g * .8], [cx - g, cy + g * .8]] }[f.severity] || arc(cx, cy, g * .86, g * .86, 0, TAU, 26); list.push({ p: [o], lw: ['LOW', 'INFO'].includes(f.severity) ? 1.6 : 0, v: [1, .6, 0] }); } else list.push({ p: [[[cx - g * .7, cy], [cx - g * .15, cy + g * .6], [cx + g * .85, cy - g * .7]]], open: 1, lw: fs * .1, v: [.8, .5, 0] });
    const a = x + fs * 1.15; list.push(T(t, a, by, fs, { w: f ? 640 : 460, v: [f ? 1 : .8, .55, 0] })); if (N) { const v = f ? f.severity[0] + f.severity.slice(1).toLowerCase() : 'nothing found'; list.push(T(v, W - P, by, fs * .92, { a: 'right', w: f ? 640 : 440, v: [f ? 1 : .62, .4, 0] })); } else if (f) list.push(T(f.severity[0] + f.severity.slice(1).toLowerCase(), a + width(t + '  ', fs, 640, 'condensed'), by, fs, { w: 440, v: [.75, .4, 0] })); });
  return { h: m.H, list };
}
