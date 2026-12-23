// Typewright's own engine, ported line for line from Kotlin (mbaliga/typewright, Apache-2.0): core-geometry's CornerDetection, CubicFitting,
// TypeConstraints, ContourSimplify, Extrema, Curvature and NodeEconomy, and qa's GeometricChecks. Points are [x, y]; a segment is [p0, c1, c2, p3].
const { PI, abs, min, max, ceil, sqrt, cos, atan2, hypot } = Math, EPS = 1e-9, R = (v) => Math.floor(v + .5);
const add = (a, b) => [a[0] + b[0], a[1] + b[1]], sub = (a, b) => [a[0] - b[0], a[1] - b[1]], mul = (a, k) => [a[0] * k, a[1] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1], cross = (a, b) => a[0] * b[1] - a[1] * b[0], len = (a) => hypot(a[0], a[1]);
const norm = (v, f) => { const l = len(v); if (l > EPS) return mul(v, 1 / l); const g = len(f); return g > EPS ? mul(f, 1 / g) : [1, 0]; }, rnd = (p) => [R(p[0]), R(p[1])], mod = (a, n) => ((a % n) + n) % n;
export const at = (s, t) => { const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; return [s[0][0] * a + s[1][0] * b + s[2][0] * c + s[3][0] * d, s[0][1] * a + s[1][1] * b + s[2][1] * c + s[3][1] * d]; };
const turnOf = (a, b) => atan2(cross(a, b), dot(a, b));

/* CornerDetection.kt */
export function corners(P, thr = 32 * PI / 180, win = 1, merge = 3, cluster = 150 * PI / 180) {
  const n = P.length, w = max(1, min(win, Math.floor(n / 2))), T = [], C = [];
  for (let i = 0; i < n; i++) { const t = turnOf(sub(P[i], P[mod(i - w, n)]), sub(P[(i + w) % n], P[i])); T[i] = t; if (abs(t) >= thr) C.push(i); }
  if (C.length < 2) return C;
  let cut = 0, big = -1; C.forEach((c, i) => { const j = (i + 1) % C.length, g = j ? C[j] - c : C[0] + n - c; if (g > big) { big = g; cut = j; } });
  const G = []; let last = -1e9, sum = 0;
  [...C.slice(cut).map((o) => [o, o]), ...C.slice(0, cut).map((o) => [o, o + n])].forEach(([o, e]) => { if (G.length && e - last <= merge && abs(sum + T[o]) <= cluster) { G[G.length - 1].push(o); sum += T[o]; } else { G.push([o]); sum = T[o]; } last = e; });
  return G.map((g) => g.reduce((a, b) => abs(T[b]) > abs(T[a]) ? b : a)).sort((a, b) => a - b);
}
/* CubicFitting.kt */
export function densify(P, step = 20) { const o = [], n = P.length; P.forEach((a, i) => { const b = P[(i + 1) % n], L = len(sub(b, a)); o.push(a); if (L > step) { const k = ceil(L / step); for (let s = 1; s < k; s++) o.push(rnd(add(a, mul(sub(b, a), s / k)))); } }); return o; }
const split4 = (P) => { const pick = (f) => P.reduce((b, p, i) => f(p, P[b]) ? i : b, 0); return [...new Set([pick((a, b) => a[0] > b[0]), pick((a, b) => a[0] < b[0]), pick((a, b) => a[1] > b[1]), pick((a, b) => a[1] < b[1])])].sort((a, b) => a - b); };
const arcs = (P, C) => { const n = P.length; if (C.length < 2) { const o = C[0] || 0, r = P.map((_, i) => P[(o + i) % n]); return [[...r, r[0]]]; } return C.map((s, k) => { const L = mod(C[(k + 1) % C.length] - s, n), a = []; for (let i = 0; i <= L; i++) a.push(P[(s + i) % n]); return a; }); };
const trimmed = (chs) => { const U = chs.filter((c) => len(c) > EPS).map((c) => mul(c, 1 / len(c))), S = U.reduce(add, [0, 0]); if (U.length < 3) return S; const m = norm(S, [1, 0]); let w = -1, d = 1; U.forEach((u, i) => { const q = dot(u, m); if (q < d) { d = q; w = i; } }); return w < 0 || d >= cos(20 * PI / 180) ? S : U.filter((_, i) => i !== w).reduce(add, [0, 0]); };
const fwd = (P) => { const k = min(3, P.length - 1), c = []; for (let i = 0; i < k; i++) c.push(sub(P[i + 1], P[i])); return norm(trimmed(c), sub(P[P.length - 1], P[0])); };
const bwd = (P) => { const n = P.length, k = min(3, n - 1), c = []; for (let i = 0; i < k; i++) c.push(sub(P[n - 1 - i], P[n - 2 - i])); return norm(mul(trimmed(c), -1), sub(P[0], P[n - 1])); };
const chordU = (P) => { const u = [0]; for (let i = 1; i < P.length; i++) u[i] = u[i - 1] + len(sub(P[i], P[i - 1])); const T = u[P.length - 1]; return T > EPS ? u.map((v) => v / T) : u.map((_, i) => i / max(1, P.length - 1)); };
function gen(P, u, t1, t2) {
  const p0 = P[0], p3 = P[P.length - 1]; let a = 0, b = 0, c = 0, x0 = 0, x1 = 0;
  P.forEach((p, i) => { const t = u[i], v = 1 - t, b0 = v * v * v, b1 = 3 * t * v * v, b2 = 3 * t * t * v, b3 = t * t * t, A = mul(t1, b1), B = mul(t2, b2), r = sub(p, add(mul(p0, b0 + b1), mul(p3, b2 + b3))); a += dot(A, A); b += dot(A, B); c += dot(B, B); x0 += dot(A, r); x1 += dot(B, r); });
  const L = len(sub(p3, p0)), D = a * c - b * b, sc = abs(a) + abs(c) > EPS ? abs(a) + abs(c) : 1, M = L > EPS ? L * 1.5 : 1e300; let q1 = L / 3, q2 = L / 3;
  if (abs(D) > EPS * sc) { const e = (x0 * c - x1 * b) / D, f = (a * x1 - b * x0) / D; if (isFinite(e) && isFinite(f) && e > EPS && f > EPS && e <= M && f <= M) { q1 = e; q2 = f; } }
  return [p0, add(p0, mul(t1, q1)), add(p3, mul(t2, q2)), p3];
}
const worst = (P, u, s) => { let m = 0, k = 0; P.forEach((p, i) => { const d = sub(p, at(s, u[i])), e = dot(d, d); if (e > m) { m = e; k = i; } }); return [sqrt(m), k]; };
const newton = (s, p, t) => { const v = 1 - t, q = sub(at(s, t), p), d1 = add(add(mul(sub(s[1], s[0]), 3 * v * v), mul(sub(s[2], s[1]), 6 * v * t)), mul(sub(s[3], s[2]), 3 * t * t)), d2 = add(mul(sub(add(s[2], s[0]), mul(s[1], 2)), 6 * v), mul(sub(add(s[3], s[1]), mul(s[2], 2)), 6 * t)), D = dot(d1, d1) + dot(q, d2); if (!D || !isFinite(D)) return t; const c = t - dot(q, d1) / D; return isFinite(c) ? min(1, max(0, c)) : t; };
function fitArc(P, t1, t2, tol, its) {
  if (P.length === 2) return [gen(P, chordU(P), t1, t2)];
  let u = chordU(P), s = gen(P, u, t1, t2), [e, k] = worst(P, u, s);
  if (e > tol) for (let i = 0; i < its; i++) { u = u.map((t, j) => newton(s, P[j], t)); s = gen(P, u, t1, t2); [e, k] = worst(P, u, s); if (e <= tol) break; }
  if (e <= tol || k <= 0 || k >= P.length - 1) return [s];
  const c = norm(sub(P[k + 1], P[k - 1]), sub(P[P.length - 1], P[0])); return [...fitArc(P.slice(0, k + 1), t1, mul(c, -1), tol, its), ...fitArc(P.slice(k), c, t2, tol, its)];
}
const close = (S) => { const Q = S.map((s) => [rnd(s[0]), rnd(s[1]), rnd(s[2])]); return Q.map((q, i) => [...q, Q[(i + 1) % Q.length][0]]); }; // buildCubicContour
export function fit(P, tol = 2) { const D = densify(P), C = corners(D), K = C.length ? C : split4(D); return close(arcs(D, K).flatMap((a) => fitArc(a, fwd(a), bwd(a), tol, 4))); }
/* TypeConstraints.kt */
export function extremaT(s, k) { const d0 = s[1][k] - s[0][k], d1 = s[2][k] - s[1][k], d2 = s[3][k] - s[2][k], a = d0 - 2 * d1 + d2, b = 2 * (d1 - d0); let r = []; if (!a) r = b ? [-d0 / b] : []; else { const D = b * b - 4 * a * d0; if (D >= 0) r = [(-b + sqrt(D)) / (2 * a), (-b - sqrt(D)) / (2 * a)]; } return r.filter((t) => t > 0 && t < 1).sort((x, y) => x - y); }
export function cut(s, t) { const m = (a, b) => add(a, mul(sub(b, a), t)), a = m(s[0], s[1]), b = m(s[1], s[2]), c = m(s[2], s[3]), d = m(a, b), e = m(b, c), f = m(d, e); return [[s[0], a, d, f], [f, e, c, s[3]]]; }
const cutMany = (s, T) => { const o = []; let done = 0; T.forEach((t) => { const l = (t - done) / (1 - done); if (l <= 0 || l >= 1) return; const [a, b] = cut(s, l); o.push(a); s = b; done = t; }); o.push(s); return o; };
const bulge = (s, t) => { const c = sub(s[3], s[0]), l = len(c); return l < EPS ? 0 : abs(cross(c, sub(at(s, t), s[0]))) / l; };
export const withExtrema = (S, m = .5) => close(S.flatMap((s) => cutMany(s, [...new Set([...extremaT(s, 0), ...extremaT(s, 1)])].filter((t) => bulge(s, t) >= m).sort((a, b) => a - b))));
const snapTan = (a, c, thr) => { const x = c[0] - a[0], y = c[1] - a[1]; if (!x && !y) return c; const g = mod(atan2(y, x), PI); return min(g, PI - g) <= thr ? [c[0], a[1]] : abs(g - PI / 2) <= thr ? [a[0], c[1]] : c; };
const snapTangents = (S, deg = .5) => close(S.map((s) => [s[0], snapTan(s[0], s[1], deg * PI / 180), snapTan(s[3], s[2], deg * PI / 180), s[3]]));
export const straight = (s, tol = 1.5) => { const c = sub(s[3], s[0]), l = len(c); return l < EPS || max(abs(cross(c, sub(s[1], s[0]))), abs(cross(c, sub(s[2], s[0])))) / l <= tol; };
function snapMetrics(S, lines, d = 2) { if (!lines.length) return S; const ys = S.map((s) => s[0][1]), N = S.map((s, i) => { const y = s[0][1], L = lines.reduce((a, b) => abs(y - b) < abs(y - a) ? b : a), g = abs(y - L); if (!g || g > d) return s[0]; const flat = ys.filter((v) => v === y).length > 1, cv = !straight(S[mod(i - 1, S.length)]) || !straight(s); return !flat && cv ? s[0] : [s[0][0], L]; }); return S.map((s, i) => [N[i], s[1], s[2], N[(i + 1) % N.length]]); }
export const constrain = (S, lines = [0, 500, 700]) => snapMetrics(snapTangents(withExtrema(S)), lines);
/* ContourSimplify.kt: joins two segments that are one straight line */
const offLine = (s, a, c) => { const d = sub(c, a), l = len(d); let m = 0; for (let i = 0; i <= 12; i++) { const p = at(s, i / 12); m = max(m, l < EPS ? len(sub(p, a)) : abs(cross(d, sub(p, a))) / l); } return m; };
export function simplify(S, tol = 1.5) { S = S.slice(); for (let go = true; go && S.length > 1;) { go = false; for (let i = 0; i < S.length; i++) { const p = mod(i - 1, S.length), a = S[p][0], c = S[i][3]; if (max(offLine(S[p], a, c), offLine(S[i], a, c)) > tol) continue; S[p] = [a, add(a, mul(sub(c, a), 1 / 3)), add(a, mul(sub(c, a), 2 / 3)), c]; S.splice(i, 1); go = true; break; } } return close(S); }
export const finish = (P, tol = 2, lines) => simplify(constrain(fit(P, tol), lines));
/* Curvature.kt */
export function curvature(s, t) { const u = 1 - t, a = sub(s[1], s[0]), b = sub(s[2], s[1]), c = sub(s[3], s[2]), v = add(add(mul(a, 3 * u * u), mul(b, 6 * u * t)), mul(c, 3 * t * t)), w = add(mul(sub(b, a), 6 * u), mul(sub(c, b), 6 * t)), k = len(v); return k <= EPS ? 0 : cross(v, w) / (k * k * k); }
/* GeometricChecks.kt: Google Fonts' published outline thresholds. Each finding is [check, contour, x, y]. */
export function checks(contours, lines = { baseline: 0, 'cap height': 700 }) {
  const F = [], deg = (a) => abs(a) * 180 / PI;
  contours.forEach((S, k) => {
    const ch = S.map((s) => [rnd(s[0]), rnd(s[3])]), L = ch.map(([a, b]) => len(sub(b, a))), tot = L.reduce((a, b) => a + b, 0), n = ch.length;
    S.forEach((s) => { const p = s[0], y = p[1]; for (const v of Object.values(lines)) if (v !== y && abs(v - y) <= 2) { F.push(['miss', k, ...p]); break; } });
    ch.forEach(([a, b], i) => { const [c, d] = ch[(i + 1) % n]; if (n > 1 && L[i] && L[(i + 1) % n]) { const g = turnOf(sub(b, a), sub(d, c)); if (abs(g) < .1) F.push(['collinear', k, ...b, deg(g)]); if (abs(g) <= .25) F.push(['jaggy', k, ...b, deg(g)]); }
      if (L[i] < 3 || L[i] < tot * .006) F.push(['short', k, ...a, L[i]]);
      if (L[i]) { const th = atan2(b[1] - a[1], b[0] - a[0]), q = PI / 2, f = mod(th, q), v = min(f, q - f); if (v > 0 && v <= .5 * PI / 180) F.push(['semi', k, ...a, deg(v)]); } });
    S.forEach((s) => [0, 1].forEach((x) => extremaT(s, x).forEach((t) => F.push(['extrema', k, ...rnd(at(s, t))]))));
  }); return F;
}
export const asLines = (P) => P.map((p, i) => { const q = P[(i + 1) % P.length]; return [p, add(p, mul(sub(q, p), 1 / 3)), add(p, mul(sub(q, p), 2 / 3)), q]; });
export const count = (C) => { const on = C.reduce((a, S) => a + S.length, 0), cur = C.reduce((a, S) => a + S.filter((s) => !straight(s)).length, 0); return { on, off: cur * 2, curves: cur }; };
export { add, sub, mul, dot, cross, len };
