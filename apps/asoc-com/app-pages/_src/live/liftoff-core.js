// Liftoff's own logic, translated from its Kotlin. No drawing here.
// TextMatch, AppMatcher and Calculator: search-engine/palette. Rings: RadarRings.kt. Mixing: SearchData.kt. Wheel: WheelDrawer.kt, PuckSectionsGeometry.kt.
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, TAU = Math.PI * 2;

/* ---- TextMatch.kt ---- */
export const norm = (s) => s.normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase().trim();
export const words = (n) => n.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
export function oneEdit(a, b) {
  if (a === b) return false; const d = a.length - b.length; if (d > 1 || d < -1) return false;
  if (d === 0) { const f = []; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) f.push(i); if (f.length === 1) return true; return f.length === 2 && f[1] === f[0] + 1 && a[f[0]] === b[f[1]] && a[f[1]] === b[f[0]]; }
  const [l, s] = d > 0 ? [a, b] : [b, a]; let i = 0; while (i < s.length && l[i] === s[i]) i++; return l.slice(i + 1) === s.slice(i);
}
const TG = new Map(); const target = (raw) => { let t = TG.get(raw); if (!t) { const text = norm(raw), w = words(text); t = { text, words: w, initials: w.map((x) => x[0]).join('') }; TG.set(raw, t); } return t; };
export function score(query, raw) {
  const q = norm(query), t = target(raw); if (!q || !t.text) return 0; if (t.text === q) return 1;
  if (t.words.length >= 2 && q.length >= 2 && t.initials === q) return .95; if (t.text.startsWith(q)) return .92;
  const qs = words(q); if (qs.length > 1) { if (qs.every((w) => t.words.some((x) => x.startsWith(w)))) return .8; } else if (t.words.some((x) => x.startsWith(q))) return .82;
  if (qs.length === 1 && q.length >= 2 && t.initials.startsWith(q)) return .78; if (q.length >= 2 && t.text.includes(q)) return .6;
  if (q.length >= 4 && qs.length === 1 && t.words.some((w) => [q.length - 1, q.length, q.length + 1].some((n) => w.length >= n && oneEdit(q, w.slice(0, n))))) return .5;
  return 0;
}
export const searchApps = (apps, q) => apps.map((a) => [a, score(q, a.n)]).filter((h) => h[1] > 0).map(([a, s]) => [a, s - a.n.length * .0005]).sort((x, y) => y[1] - x[1] || x[0].n.toLowerCase().localeCompare(y[0].n.toLowerCase())).map((h) => h[0]);

/* ---- SettingsIndex.kt: every word must match; title, a title word, then hidden synonyms ---- */
export function searchSettings(list, q) {
  const ws = q.trim().toLowerCase().split(/\s+/).filter(Boolean); if (!ws.length) return [];
  const sc = (e, w) => { const t = e.n.toLowerCase(); if (t.startsWith(w)) return 100; if (t.split(/[ \-·]/).some((x) => x.startsWith(w))) return 80; if (t.includes(w)) return 60; if ((e.kw || []).some((k) => k.split(/[ \-/]/).some((x) => x.startsWith(w)))) return 25; return 0; };
  return list.map((e, i) => { let t = 0; for (const w of ws) { const s = sc(e, w); if (!s) return null; t += s; } if (e.n.toLowerCase().startsWith(ws.join(' '))) t += 20; return [e, t, i]; }).filter(Boolean).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map((x) => x[0]);
}

/* ---- Calculator.kt ---- */
export function calc(input) {
  const q = input.trim(); if (!q || q.length > 120) return null; let n = q;
  if (q.includes(',') && !q.includes('.') && !/\d,\d{3}(?!\d)/.test(q) && !/(?<!\d),|,(?!\d)/.test(q)) n = q.replace(/(?<=\d),(?=\d)/g, '.');
  return convert(n) || arith(n);
}
export const fmt = (v) => { if (v === Math.floor(v) && Math.abs(v) < 1e15) return String(v === 0 ? 0 : v); if (Math.abs(v) >= 1e15 || Math.abs(v) < 1e-9) return v.toExponential(6); const mag = Math.floor(Math.log10(Math.abs(v))), d = clamp(9 - mag, 0, 12); return v.toFixed(d).replace(/0+$/, '').replace(/\.$/, ''); };
function arith(q) {
  const s = q.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/ x /g, ' * ').replace(/=+$/, '').trim(); if (!/\d/.test(s) || /[^\p{L}\p{N} +\-*/^().,%]/u.test(s)) return null;
  let i = 0, op = false; const bad = () => { throw 0; }, skip = () => { while (s[i] === ' ') i++; }, peek = () => { skip(); return s[i] || '\0'; };
  const expr = () => { let v = term(); for (;;) { const c = peek(); if (c !== '+' && c !== '-') return v; i++; op = true; const st = i, r = term(), t = s.slice(st, i).trim(), add = /^[\d.]+\s*%$/.test(t) ? v * r : r; v = c === '+' ? v + add : v - add; } };
  const term = () => { let v = unary(); for (;;) { const c = peek(); if (c === '*') { i++; op = true; v *= unary(); } else if (c === '/') { i++; op = true; const d = unary(); if (d === 0) bad(); v /= d; } else if (c === 'o' && s.startsWith('of', i)) { i += 2; op = true; v *= unary(); } else return v; } };
  const unary = () => { const c = peek(); if (c === '-') { i++; return -unary(); } if (c === '+') { i++; return unary(); } const b = post(); if (peek() === '^') { i++; op = true; return Math.pow(b, unary()); } return b; };
  const post = () => { let v = atom(); while (peek() === '%') { i++; op = true; v /= 100; } return v; };
  const atom = () => { const c = peek(); if (c === '(') { i++; const v = expr(); if (peek() !== ')') bad(); i++; return v; } if (/[\d.]/.test(c)) { const st = i; while (/[\d.]/.test(s[i] || '')) i++; const v = Number(s.slice(st, i)); if (Number.isNaN(v)) bad(); return v; }
    if (/[a-z]/i.test(c)) { const st = i; while (/[a-z]/i.test(s[i] || '')) i++; const w = s.slice(st, i).toLowerCase(); if (w === 'pi') return Math.PI; if (w === 'e') return Math.E; if (w === 'sqrt') { op = true; if (peek() !== '(') bad(); i++; const v = expr(); if (peek() !== ')' || v < 0) bad(); i++; return Math.sqrt(v); } } return bad(); };
  let v; try { v = expr(); skip(); if (i !== s.length) return null; } catch { return null; } return op && Number.isFinite(v) ? fmt(v) : null;
}
const U = {}; ['L 0.001 mm mm millimeter millimeters', 'L 0.01 cm cm centimeter centimeters', 'L 1 m m meter meters metre metres', 'L 1000 km km kilometer kilometers kilometre kilometres', 'L 0.0254 in in inch inches', 'L 0.3048 ft ft foot feet', 'L 0.9144 yd yd yard yards', 'L 1609.344 mi mi mile miles', 'L 1e-9 nm nm', 'L 1852 nmi nmi', 'M 1 g g gram grams', 'M 1000 kg kg kilo kilos kilogram kilograms', 'M 28.349523125 oz oz ounce ounces', 'M 453.59237 lb lb lbs pound pounds', 'V 0.001 ml ml', 'V 1 l l liter liters litre litres', 'V 3.785411784 gal gal gallon gallons', 'V 0.2365882365 cup cup cups', 'S 1 m/s m/s mps', 'S 0.2777777777777778 km/h km/h kmh kph', 'S 0.44704 mph mph', 'S 0.514444444 kn kn knot knots', 'D 1e6 MB mb', 'D 1e9 GB gb', 'D 1e12 TB tb', 'T 0 °C c °c celsius', 'T 1 °F f °f fahrenheit', 'T 2 K k kelvin'].forEach((l) => { const [k, f, n, ...w] = l.split(' '); w.forEach((x) => { U[x] = { k, f: +f, n }; }); });
function convert(q) {
  const m = /^(-?[0-9]*\.?[0-9]+)\s*([a-z°/ -]+?)\s+(?:to|in|into|as|->)\s+([a-z°/ -]+)$/i.exec(q.trim()); if (!m) return null; const n = +m[1], a = U[m[2].trim().toLowerCase()], b = U[m[3].trim().toLowerCase()]; if (!a || !b || a.k !== b.k) return null;
  if (a.k === 'T') { const c = a.f === 0 ? n : a.f === 1 ? (n - 32) * 5 / 9 : n - 273.15; return fmt(b.f === 0 ? c : b.f === 1 ? c * 9 / 5 + 32 : c + 273.15) + b.n; } return fmt(n * a.f / b.f) + ' ' + b.n;
}

/* ---- RadarRings.kt ---- */
export const CAP = [5, 9, 13, 17], RADII = [140, 232, 324, 416];
export const assign = (n, lim = CAP) => { const o = []; lim.forEach((c, r) => { while (c > 0 && o.length < n) { o.push(r); c--; } }); return o; };
export const evenAngles = (n, ring) => { const t = ring % 2 ? Math.PI / Math.max(n, 1) : 0; return Array.from({ length: n }, (_, k) => -Math.PI / 2 + t + k * TAU / n); };
export function stableOrder(prev, ranked, key, lim = CAP) {
  if (ranked.length < 2) return ranked; const rings = assign(ranked.length, lim), before = new Map(prev.map((k, i) => [k, i])), out = [];
  lim.forEach((_, r) => { const m = ranked.map((v, i) => ({ v, i })).filter((z) => rings[z.i] === r); if (!m.length) return; const pin = r === 0 ? m[0] : null, rest = m.filter((z) => z !== pin).sort((a, b) => (before.get(key(a.v)) ?? 1e9) - (before.get(key(b.v)) ?? 1e9) || a.i - b.i); if (pin) out.push(pin.v); rest.forEach((z) => out.push(z.v)); });
  for (let i = rings.length; i < ranked.length; i++) out.push(ranked[i]); return out;
}
/** SearchData.tiles, ringTiles and stripTiles: apps, people, actions and files take turns; what is no app, person or file goes to the strip. */
export function find(D, q, scope = null) {
  if (!q.trim()) { const c = (l, k) => l.map((v) => ({ ...v, k })); const all = scope === 'Contacts' ? c(D.people, 'p') : scope === 'Files' ? c(D.files, 'f') : D.used; return { ring: all.slice(0, 44), strip: [], counts: null, answer: null }; }
  const by = (l) => l.map((v) => [v, score(q, v.n)]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
  const apps = searchApps(D.apps, q), people = by(D.people), files = by(D.files), sets = searchSettings(D.settings, q), answer = calc(q), ring = [], lists = scope === 'Apps' ? [apps] : scope === 'Contacts' ? [people] : scope === 'Files' ? [files] : scope === 'Actions' || scope === 'Web' ? [] : [apps, people, files];
  for (let i = 0; ring.length < 40 && lists.some((l) => i < l.length); i++) lists.forEach((l) => l[i] && ring.push(l[i]));
  const strip = [...(answer ? [{ k: 'a', n: answer, g: 'Calculator', id: 'ans' }] : []), { k: 'w', n: `Search the web for “${q.trim()}”`, g: 'Globe', id: 'web' }, ...sets.slice(0, 5)];
  return { ring, strip, answer, counts: { Web: 1, Actions: sets.length + (answer ? 1 : 0), Apps: apps.length, Contacts: people.length, Files: files.length } };
}

/* ---- WheelDrawer.kt, bottom left corner. Angles in screen degrees, clockwise from the right ---- */
export const INSET = 63, QS = 270, MID = 45, MARGIN = 30;
export const wrapA = (v, span) => { if (span <= 0) return v; const r = v - Math.floor(v / span) * span; return r >= span ? 0 : r; };
export function metrics(w, h) {
  const m = Math.min(w, h), icon = clamp(m * .11, 40, 52), hub = Math.max(120, Math.min(m * .34, 190)), bandIn = hub + 3, bandOut = bandIn + 26, first = bandOut + 14 + icon / 2, step = Math.max(icon + 14, icon * 1.42 + 1), max = m - 10 - icon / 2;
  const per = max <= first ? 1 : Math.floor((max - first) / step) + 1, arc = Math.max(icon + 10, icon * 1.42 + 1), deg = 2 * Math.asin(Math.min(1, arc / (2 * first))) * 180 / Math.PI;
  return { icon, hub, bandIn, bandOut, bandMid: (bandIn + bandOut) / 2, first, step, per, deg, gap: deg * .35, outer: first + (per - 1) * step + icon / 2 + 16, ringIn: 59, ringOut: hub - 14 - 7 };
}
export function layout(sizes, per, step, gap) { let at = 0; const seg = sizes.map((n) => { const k = Math.max(1, Math.floor((n + per - 1) / per)), s = at, e = s + gap + k * step; at = e; return { s, e, c: (s + e) / 2, w: e - s, sp: Array.from({ length: k }, (_, i) => s + gap / 2 + step * (i + .5)) }; }); return { seg, span: at }; }
export const focused = (l, rot) => { const a = wrapA(MID - rot, l.span); return l.seg.findIndex((s) => a >= s.s && a < s.e); };
export const toGroup = (l, i, from) => { const n = l.seg.length, b = MID - l.seg[((i % n) + n) % n].c, d = wrapA(b - from + l.span / 2, l.span) - l.span / 2; return from + d; };
export function visible(l, rot, margin = MARGIN) { const o = [], lo = Math.floor((-margin - rot) / l.span) - 1, hi = Math.floor((90 + margin - rot) / l.span) + 1; for (let k = lo; k <= hi; k++) l.seg.forEach((s, i) => { const a = s.s + k * l.span + rot, b = s.e + k * l.span + rot; if (b < -margin || a > 90 + margin) return; o.push({ i, turn: k * l.span }); }); return o; }

/* ---- PuckSectionsGeometry.kt: the white shortcut ring, eight segments, bottom left (its order runs against the clock) ---- */
export const puckAngle = (p, i, n = 8) => 315 - (i - p) * 360 / n;

/* ---- SphereGeometry.kt: the coverflow lens ---- */
const SR = 12 * Math.PI / 180; export const magAt = (o, f = 1.85) => 1 + (f - 1) * sm(0, 1, 1 - Math.abs(o) / 5.4);
export const txAt = (o, f = 1.85, R = 550) => { const a = Math.abs(o); let s = 0; for (let k = 0; k < 8; k++) { const t = a * (k + .5) / 8; s += Math.cos(Math.min(t * SR, 1.466)) * magAt(t, f); } return Math.sign(o) * R * SR * (a / 8) * s; };

/* ---- RadarBackdropMath.kt ---- */
export const hash01 = (a, b) => { let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h & 0xFFFFFF) / 16777216; };
export function dotGrid(w, h, pitch = 24) { const S = 189.5 / 440, por = h > w, rx = por ? w * S : w / 2, ry = por ? h / 2 : h * S, c = Math.floor(w / pitch), r = Math.floor(h / pitch), x0 = (w - (c - 1) * pitch) / 2, y0 = (h - (r - 1) * pitch) / 2, o = []; for (let j = 0; j < r; j++) for (let i = 0; i < c; i++) { const x = x0 + i * pitch, y = y0 + j * pitch, d = Math.hypot((x - w / 2) / rx, (y - h / 2) / ry); if (1 - d < .02) continue; o.push([x, y, 1 - d, d, hash01(i, j) * .4]); } return o; }
export const breath = (t, d, ph) => .5 + .5 * Math.sin(TAU * ((t % 5.5) / 5.5 - .55 * d - ph));
export const SCOPE = [.14, .28, .44, .62, .82];
/* ---- BackgroundCurves.kt: how the Spire grows with the signal ---- */
export const at5 = (t, l) => { l = clamp(l, 0, 4); const i = Math.min(3, Math.floor(l)); return t[i] + (t[i + 1] - t[i]) * (l - i); };
export const SPIRE = { h: [.14, .26, .38, .49, .58], core: [.06, .32, .58, .82, 1], bloom: [.25, .45, .65, .85, 1] };
