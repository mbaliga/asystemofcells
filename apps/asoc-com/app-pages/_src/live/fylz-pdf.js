// Fylz draws PDF pages with Android's PdfRenderer. The browser has none, so this reads plain PDFs (standard fonts, lines, shapes)
// and draws those. Anything it does not know makes it stop, and the app's own "cannot render" path is shown instead.
import { unzlib } from './fylz-inflate.js';
const lat = (b) => { let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return s; };
const WS = /[\0\t\n\f\r ]/, DL = /[()<>[\]{}/%]/;
export function lexer(s, p = 0) {
  const next = () => {
    for (;;) { while (p < s.length && WS.test(s[p])) p++; if (s[p] === '%') { while (p < s.length && !/[\r\n]/.test(s[p])) p++; } else break; }
    if (p >= s.length) return null; const c = s[p];
    if (c === '/') { let e = ++p; while (e < s.length && !WS.test(s[e]) && !DL.test(s[e])) e++; const n = s.slice(p, e).replace(/#(..)/g, (_, h) => String.fromCharCode(parseInt(h, 16))); p = e; return { name: n }; }
    if (c === '(') { let d = 1, o = ''; p++; for (; p < s.length; p++) { let ch = s[p]; if (ch === '\\') { ch = s[++p]; const oct = /^[0-7]{1,3}/.exec(s.slice(p, p + 3)); if (oct) { o += String.fromCharCode(parseInt(oct[0], 8)); p += oct[0].length - 1; } else if (ch === '\r' || ch === '\n') { if (ch === '\r' && s[p + 1] === '\n') p++; } else o += { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' }[ch] || ch; continue; } if (ch === '(') d++; if (ch === ')' && !--d) { p++; break; } o += ch; } return { str: o }; }
    if (c === '<' && s[p + 1] !== '<') { const e = s.indexOf('>', p), h = s.slice(p + 1, e).replace(/\s/g, ''); p = e + 1; return { str: (h.length % 2 ? h + '0' : h).replace(/../g, (x) => String.fromCharCode(parseInt(x, 16))) }; }
    if (c === '<' || c === '>') { p += 2; return { op: c + c }; } if (c === '[' || c === ']') { p++; return { op: c }; }
    let e = p; while (e < s.length && !WS.test(s[e]) && !DL.test(s[e])) e++; if (e === p) e++; const w = s.slice(p, e); p = e; return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(w) ? +w : { op: w };
  };
  const value = () => { const t = next(); return t && t.op === '<<' ? dict() : t && t.op === '[' ? arr() : t; };
  const arr = () => { const a = []; for (;;) { const v = value(); if (!v && v !== 0) return a; if (v.op === ']') return a; if (v.op === 'R') { a.pop(); a.push({ ref: a.pop() }); } else a.push(v); } };
  const dict = () => { const d = {}; for (let k = next(); k && k.name !== undefined;) { const v = value(); let n = next(); if (typeof v === 'number' && typeof n === 'number') { const r = next(); if (r && r.op === 'R') { d[k.name] = { ref: v }; n = next(); } } else d[k.name] = v; if (typeof v === 'number' && !(d[k.name] && d[k.name].ref)) d[k.name] = v; k = n; } return d; };
  return { value, pos: () => p, seek: (x) => { p = x; } };
}
export function openPdf(b) {
  const s = lat(b), objs = new Map(), re = /(\d+)\s+(\d+)\s+obj\b/g; let m;
  while ((m = re.exec(s))) { const L = lexer(s, re.lastIndex), v = L.value(); let data = null; const q = /^\s*stream(\r\n|\n)/.exec(s.slice(L.pos(), L.pos() + 24)); if (q) { const st = L.pos() + q[0].length; let len = v.Length; data = [st, len]; const e = s.indexOf('endstream', st); re.lastIndex = e < 0 ? s.length : e; if (typeof len !== 'number') data[1] = e - st; } objs.set(+m[1], { v, data }); }
  const get = (x) => (x && x.ref !== undefined ? (objs.get(x.ref) || {}).v : x);
  const stream = (x) => { const o = x.v ? x : objs.get(x.ref); if (!o || !o.data) throw Error('missing stream'); let d = b.subarray(o.data[0], o.data[0] + o.data[1]); for (const f of [].concat(get(o.v.Filter) || [])) { if (f.name === 'ASCII85Decode') d = a85(d); else if (f.name === 'FlateDecode' && !o.v.DecodeParms) d = unzlib(d); else throw Error('filter ' + f.name); } return d; };
  for (const o of [...objs.values()]) if (o.v && o.v.Type && o.v.Type.name === 'ObjStm') { const t = lat(stream(o)), L = lexer(t), N = get(o.v.N), I = []; for (let i = 0; i < N; i++) I.push([L.value(), L.value()]); for (const [n, off] of I) if (!objs.has(n)) objs.set(n, { v: lexer(t, get(o.v.First) + off).value(), data: null }); }
  const cat = [...objs.values()].map((o) => o.v).find((v) => v && v.Type && v.Type.name === 'Catalog'); if (!cat || s.includes('/Encrypt')) throw Error('Unable to render this PDF page.');
  const pages = [], walk = (n, inh) => { const v = get(n); if (!v || pages.length > 2000) return; const i = { MediaBox: v.MediaBox || inh.MediaBox, Resources: v.Resources || inh.Resources, Rotate: v.Rotate ?? inh.Rotate }; if (v.Kids) for (const k of get(v.Kids)) walk(k, i); else pages.push({ ...i, Contents: v.Contents }); }; walk(cat.Pages, {});
  if (!pages.length) throw Error('This PDF has no pages.');
  const box = (i) => get(pages[i].MediaBox).map((x) => get(x));
  return { raw: { get, stream, pages, box }, count: pages.length, size: (i) => { const r = box(i); return [r[2] - r[0], r[3] - r[1]]; }, draw(i, g, w, h) {
    const P = pages[i], r = box(i), res = get(P.Resources) || {}, fonts = get(res.Font) || {}; if (P.Rotate) throw Error('rotated'); const src = [].concat(get(P.Contents) && get(P.Contents).length ? get(P.Contents) : P.Contents || []).map((c) => lat(stream(c))).join('\n');
    g.save(); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.transform(w / (r[2] - r[0]), 0, 0, -h / (r[3] - r[1]), -r[0] * w / (r[2] - r[0]), h + r[1] * h / (r[3] - r[1])); run(src, g, (n) => { const f = get(fonts[n]); if (!f || !f.BaseFont || f.FontDescriptor || f.ToUnicode) throw Error('font'); return f.BaseFont.name; }); g.restore();
  } };
}
function a85(d) { const o = []; let t = [], put = (n) => { let v = 0; for (let i = 0; i < 5; i++) v = v * 85 + (t[i] ?? 84); for (let i = 0; i < n; i++) o.push(Math.floor(v / 256 ** (3 - i)) & 255); t = []; }; for (const c of d) { if (c === 126) break; if (c === 122 && !t.length) o.push(0, 0, 0, 0); else if (c > 32 && c < 118) { t.push(c - 33); if (t.length === 5) put(4); } } if (t.length > 1) put(t.length - 1); return new Uint8Array(o); }
const css = (n) => `${/Oblique|Italic/.test(n) ? 'italic ' : ''}${/Bold/.test(n) ? 'bold ' : ''}SIZEpx ${/^Courier/.test(n) ? '"Courier New",Courier,monospace' : /^Times/.test(n) ? '"Times New Roman",Times,serif' : 'Helvetica,Arial,"Liberation Sans",sans-serif'}`;
function run(src, g, font) {
  const L = lexer(src), rgb = (a) => `rgb(${a.map((x) => Math.round(x * 255)).join()})`, mul = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]];
  let st = { fill: '#000', line: '#000', f: 'Helvetica', z: 12, lead: 0, tc: 0 }, stack = [], a = [], tm, tl, clip = null, x = 0, y = 0; g.lineWidth = 1; g.beginPath();
  const paint = (f, s, even, close) => { if (close) g.closePath(); if (f) { g.fillStyle = st.fill; g.fill(even ? 'evenodd' : 'nonzero'); } if (s) { g.strokeStyle = st.line; g.stroke(); } if (clip) { g.clip(clip); clip = null; } g.beginPath(); };
  const show = (t) => { g.save(); g.transform(...tm); g.scale(1, -1); g.fillStyle = st.fill; g.font = css(st.f).replace('SIZE', st.z); g.textBaseline = 'alphabetic'; g.fillText(t, 0, 0); const w = g.measureText(t).width; g.restore(); tm = mul([1, 0, 0, 1, w + st.tc * t.length, 0], tm); };
  const td = (p, q) => { tl = mul([1, 0, 0, 1, p, q], tl); tm = tl; }, cmyk = (c) => c.slice(0, 3).map((v) => (1 - v) * (1 - c[3]));
  const O = { q() { g.save(); stack.push({ ...st }); }, Q() { g.restore(); st = stack.pop() || st; }, cm: (...m) => g.transform(...m), w: (v) => { g.lineWidth = v; }, J: (v) => { g.lineCap = ['butt', 'round', 'square'][v]; }, j: (v) => { g.lineJoin = ['miter', 'round', 'bevel'][v]; }, M() {}, i() {}, ri() {}, gs() {}, d: (v) => g.setLineDash(v),
    rg: (...c) => { st.fill = rgb(c); }, RG: (...c) => { st.line = rgb(c); }, g: (v) => { st.fill = rgb([v, v, v]); }, G: (v) => { st.line = rgb([v, v, v]); }, k: (...c) => { st.fill = rgb(cmyk(c)); }, K: (...c) => { st.line = rgb(cmyk(c)); },
    re: (p, q, w, h) => { g.moveTo(p, q); g.lineTo(p + w, q); g.lineTo(p + w, q + h); g.lineTo(p, q + h); g.closePath(); }, m: (p, q) => { g.moveTo(x = p, y = q); }, l: (p, q) => { g.lineTo(x = p, y = q); }, c: (...v) => { g.bezierCurveTo(...v); x = v[4]; y = v[5]; }, v: (...v) => { g.bezierCurveTo(x, y, ...v); x = v[2]; y = v[3]; }, y: (p, q, r, s) => { g.bezierCurveTo(p, q, r, s, r, s); x = r; y = s; }, h: () => g.closePath(),
    n: () => paint(), S: () => paint(0, 1), s: () => paint(0, 1, 0, 1), f: () => paint(1), F: () => paint(1), 'f*': () => paint(1, 0, 1), B: () => paint(1, 1), 'B*': () => paint(1, 1, 1), b: () => paint(1, 1, 0, 1), 'b*': () => paint(1, 1, 1, 1), W: () => { clip = 'nonzero'; }, 'W*': () => { clip = 'evenodd'; },
    BT() { tm = tl = [1, 0, 0, 1, 0, 0]; }, ET() {}, Tf: (n, z) => { st.f = font(n.name); st.z = z; }, TL: (v) => { st.lead = v; }, Tc: (v) => { st.tc = v; }, Tw() {}, Tr: (v) => { if (v) throw Error('mode'); }, Ts() {}, Tz: (v) => { if (v !== 100) throw Error('scale'); }, Td: td, TD: (p, q) => { st.lead = -q; td(p, q); }, Tm: (...m) => { tm = tl = m; }, 'T*': () => td(0, -st.lead), Tj: (t) => show(t.str), "'": (t) => { td(0, -st.lead); show(t.str); }, TJ: (l) => { for (const e of l) if (e.str !== undefined) show(e.str); else tm = mul([1, 0, 0, 1, -e / 1000 * st.z, 0], tm); }, BMC() {}, BDC() {}, EMC() {} };
  let n = 0; for (let t; (t = L.value()) !== null;) { if (t && t.op !== undefined) { const f = Object.prototype.hasOwnProperty.call(O, t.op) && O[t.op]; if (!f) throw Error('operator ' + t.op); if (++n > 200000) throw Error('too long'); f(...a); a = []; } else a.push(t); }
  while (stack.length) { g.restore(); stack.pop(); }
}
