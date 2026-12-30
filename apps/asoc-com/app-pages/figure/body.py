# Sculpts one athlete, left half only, as a smooth union of muscles round a skeleton, thins the mesh and gives every point two bones.
# Rest pose: facing +z, up +y, own left at +x, arms 45 degrees down. Metres. python3 body.py -> figure.bin + figure.json
import numpy as np, json, sys
from skimage.measure import marching_cubes
import fast_simplification as fs
A = np.array
r2 = np.sqrt(.5); AD = A([r2, -r2, 0.])                       # arm direction at rest
SH, HIP, U, F, TH, SN = A([.150, 1.425, -.010]), A([.088, .945, 0.]), .275, .262, .435, .430
EL = SH + AD * U; WR = EL + AD * F; HA = WR + AD * .095
KN = HIP + A([.012, -TH, .006]); AN = KN + A([.004, -SN, -.014]); 
def ln(p, a, b):
    ab = b - a; t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1); return np.linalg.norm(p - a - t[..., None] * ab, axis=-1), t
def cone(p, a, b, ra, rb):
    d, t = ln(p, A(a, float), A(b, float)); return d - (ra + (rb - ra) * t)
def ell(p, c, r, R=None):
    q = p - A(c, float)
    if R is not None: q = q @ R
    r = A(r, float); k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def su(a, b, k): h = np.clip(k - np.abs(a - b), 0, None) / k; return np.minimum(a, b) - h * h * k * .25
def ss(a, b, k): h = np.clip(k - np.abs(-b - a), 0, None) / k; return np.maximum(a, -b) + h * h * k * .25
def rot(axis, a):
    c, s = np.cos(a), np.sin(a); i = 'xyz'.index(axis); m = np.eye(3); j, k = (i + 1) % 3, (i + 2) % 3; m[j, j] = m[k, k] = c; m[j, k] = -s; m[k, j] = s; return m
# frame along the arm: x along, y up-ish, z front
AR = np.stack([AD, A([r2, r2, 0.]), A([0, 0, 1.])], 1)
def arm(u, v, w): return SH + AR @ A([u, v, w], float)
def sdf(P):
    q = P.copy(); q[..., 0] = np.abs(q[..., 0])
    # trunk
    d = ell(q, [0, 1.265, -.004], [.150, .200, .100])                     # rib cage
    d = su(d, ell(q, [0, 1.075, .002], [.118, .135, .083]), .10)         # waist
    d = su(d, ell(q, [.030, .955, -.004], [.112, .100, .090]), .09)      # pelvis
    d = su(d, ell(q, [.062, .915, -.052], [.078, .085, .072]), .05)      # glute
    d = su(d, ell(q, [.068, 1.335, .062], [.082, .062, .034], rot('z', .25)), .06)   # pec
    d = su(d, ell(q, [.098, 1.270, -.056], [.060, .135, .042], rot('z', -.16)), .06)   # lat
    d = su(d, ell(q, [.060, 1.400, -.052], [.095, .060, .040], rot('z', -.35)), .05)   # upper back
    d = su(d, cone(q, [.022, 1.500, -.018], [.135, 1.437, -.014], .034, .036), .045)   # trapezius
    d = ss(d, cone(q, [0, 1.00, -.112], [0, 1.36, -.128], .010, .010), .05)            # spine furrow
    # shoulder and arm
    d = su(d, ell(q, SH + A([.012, -.004, 0]), [.064, .062, .060]), .05)
    d = su(d, ell(q, arm(.055, .012, 0), [.082, .046, .052], AR), .04)   # deltoid
    a = cone(q, arm(.02, 0, 0), arm(U, 0, 0), .044, .034)
    a = su(a, ell(q, arm(.155, .002, .020), [.078, .034, .031], AR), .03) # biceps
    a = su(a, ell(q, arm(.135, -.004, -.022), [.092, .036, .030], AR), .03) # triceps
    a = su(a, cone(q, arm(U, 0, -.002), arm(U + F, 0, 0), .034, .0225), .02)
    a = su(a, ell(q, arm(U + .070, .006, .002), [.086, .037, .034], AR), .03)   # forearm
    d = su(d, a, .035)
    # a loosely closed hand
    h = ell(q, arm(U + F + .052, -.002, .002), [.050, .021, .040], AR)
    for i in range(4):
        z = .030 - i * .0195; kn = arm(U + F + .090 - abs(i - 1) * .004, .004, z); md = arm(U + F + .108 - i * .003, -.022, z); tp = arm(U + F + .078, -.036, z * .92)
        f = su(cone(q, kn, md, .0108, .0100), cone(q, md, tp, .0100, .0092), .006); h = su(h, f, .008)
    h = su(h, su(cone(q, arm(U + F + .022, -.004, .034), arm(U + F + .058, -.018, .050), .014, .0125), cone(q, arm(U + F + .058, -.018, .050), arm(U + F + .088, -.032, .034), .0125, .010), .008), .014)
    d = su(d, h, .022)
    # neck and head
    d = su(d, cone(q, [0, 1.425, -.016], [0, 1.555, .004], .058, .050), .04)
    hd = ell(q, [0, 1.674, -.006], [.079, .101, .099]); hd = su(hd, ell(q, [0, 1.605, .040], [.052, .062, .052]), .05)        # skull, jaw
    hd = su(hd, ell(q, [0, 1.578, .066], [.026, .020, .022]), .03)                                                              # chin
    hd = su(hd, cone(q, [0, 1.662, .088], [0, 1.632, .104],   .0070, .0110), .016)                                                # nose
    hd = su(hd, ell(q, [.026, 1.684, .068], [.034, .012, .020]), .03)                                                            # brow
    hd = su(hd, ell(q, [0, 1.606, .082], [.024, .012, .012]), .02)                                                               # lips
    hd = su(hd, ell(q, [.078, 1.645, -.004], [.009, .030, .018], rot('x', -.2)), .010)                                          # ear
    d = su(d, hd, .03)
    # leg
    l = cone(q, HIP + A([.006, -.02, 0]), KN, .078, .050)
    l = su(l, ell(q, HIP + A([.022, -.190, .030]), [.056, .165, .050]), .05)     # quads
    l = su(l, ell(q, HIP + A([.004, -.215, -.032]), [.050, .150, .044]), .05)    # hamstring
    l = su(l, ell(q, KN + A([.0, .004, .020]), [.036, .042, .032]), .03)         # knee
    s = cone(q, KN, AN, .045, .031); s = su(s, ell(q, KN + A([.004, -.125, -.032]), [.046, .110, .042]), .04); l = su(l, s, .03)
    ft = cone(q, AN + A([0, -.030, -.024]), AN + A([.012, -.056, .105]), .032, .026); ft = su(ft, ell(q, AN + A([.014, -.062, .128]), [.043, .022, .062]), .03); ft = su(ft, ell(q, AN + A([0, -.052, -.034]), [.030, .034, .034]), .03)
    l = su(l, ft, .025); d = su(d, l, .045)
    return np.maximum(d, -(q[..., 1] - .003))                                       # flat soles
st = .0075; lo, hi = A([-.03, -.02, -.20]), A([.62, 1.80, .22]); n = np.ceil((hi - lo) / st).astype(int)
ax = [lo[i] + st * np.arange(n[i]) for i in range(3)]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1)
D = np.concatenate([sdf(G[i:i + 12]) for i in range(0, n[0], 12)], 0)
# cut at the middle so the halves meet exactly
D = np.maximum(D, -(G[..., 0]) - 1e-9) if False else D
v, f, _, _ = marching_cubes(D, 0, spacing=(st,) * 3); v += lo
want = int(sys.argv[1]) if len(sys.argv) > 1 else 11000
# keep only the left half: clip triangles at x = 0
def clip(v, f):
    v = list(map(tuple, v)); out = []; cut = {}
    def mid(a, b):
        k = (min(a, b), max(a, b))
        if k not in cut: t = v[a][0] / (v[a][0] - v[b][0]); cut[k] = len(v); v.append((0., v[a][1] + t * (v[b][1] - v[a][1]), v[a][2] + t * (v[b][2] - v[a][2])))
        return cut[k]
    for a, b, c in f:
        s = [v[i][0] >= 0 for i in (a, b, c)]; t = [a, b, c]
        if all(s): out.append(t); continue
        if not any(s): continue
        p = []
        for i in range(3):
            i2 = (i + 1) % 3
            if s[i]: p.append(t[i])
            if s[i] != s[i2]: p.append(mid(t[i], t[i2]))
        for i in range(1, len(p) - 1): out.append([p[0], p[i], p[i + 1]])
    v = np.array(v); f = np.array(out); u, inv = np.unique(f, return_inverse=True); return v[u], inv.reshape(-1, 3)
v, f = fs.simplify(v.astype(np.float32), f.astype(np.int32), target_count=int(want * 2.0 * .54), agg=3) if want else (v, f)
v, f = clip(v.astype(float), f)
e = 1e-3; N = np.stack([sdf(v + A(o) * e) - sdf(v - A(o) * e) for o in np.eye(3)], -1); N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9; N[np.abs(v[:, 0]) < 1e-6, 0] = 0
N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9
# bones: 0 pelvis 1 waist 2 chest 3 neck 4 head 5 upper arm 6 forearm 7 hand 8 thigh 9 shin 10 foot
J = {(0, 1): (A([0, 1.03, 0.]), A([0, 1., 0]), .07), (1, 2): (A([0, 1.17, -.01]), A([0, 1., 0]), .08), (2, 3): (A([0, 1.475, -.012]), A([0, 1., .1]), .035), (3, 4): (A([0, 1.565, .0]), A([0, 1., .35]), .035),
     (2, 5): (SH, AD, .070), (5, 6): (EL, AD, .040), (6, 7): (WR, AD, .022), (0, 8): (HIP, A([.25, -1, 0]), .085), (8, 9): (KN, A([0, -1, 0.]), .055), (9, 10): (AN, A([0, -.8, .6]), .030)}
def smt(t): t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)
armd, armt = ln(v, SH + AD * .01, HA + AD * .05); isarm = (armd < .085) & (v[:, 0] > .10) & (((v - SH) @ AD) > -.07) & ~((v[:, 0] < .185) & (v[:, 1] < 1.34))
isleg = v[:, 1] < .99
chains = np.where(isarm, 1, np.where(isleg, 2, 0)); B = np.zeros((len(v), 2), int); W = np.zeros(len(v))
seq = {0: [(0, 1), (1, 2), (2, 3), (3, 4)], 1: [(2, 5), (5, 6), (6, 7)], 2: [(0, 8), (8, 9), (9, 10)]}
for i, p in enumerate(v):
    a = {0: 0, 1: 2, 2: 0}[chains[i]]; b, w = a, 0.
    for (x, y) in seq[chains[i]]:
        c, axis, r = J[(x, y)]; t = smt(((p - c) @ (axis / np.linalg.norm(axis)) / r + 1) / 2)
        if (x, y) == (0, 8): t *= max(smt(p[0] / .055), smt((.86 - p[1]) / .06))
        if (x, y) == (2, 5) and (p - SH) @ AD < .16: t *= smt(1 - (np.linalg.norm(p - SH - AD * ((p - SH) @ AD)) - .058) / .050)
        if t <= 0: break
        a, b, w = x, y, t
        if t < 1: break
    if chains[i] == 0 and p[0] > .05 and 1.18 < p[1] < 1.52:                 # the armpit and the top of the shoulder give a little with the arm
        c, axis, r = J[(2, 5)]; u = (p - SH) @ AD; t = smt((u / r + 1) / 2) * smt(1 - (np.linalg.norm(p - SH - AD * u) - .058) / .050)
        if t > w * .5: a, b, w = 2, 5, t
    B[i] = (a, b); W[i] = w
np.savez('mesh.npz', v=v, f=f, n=N, b=B, w=W)
P = np.round(v / 2 * 32767).astype('<i2'); Nq = np.round(N * 127).astype('i1'); rec = np.zeros(len(v), dtype=[('p', '<i2', 3), ('a', 'u1', 2), ('n', 'i1', 3), ('w', 'u1')]); rec['p'] = P; rec['a'] = B; rec['n'] = Nq; rec['w'] = np.round(W * 255)
import base64; blob = rec.tobytes() + f.astype('<u2').tobytes(); open('figure.b64', 'w').write(base64.b64encode(blob).decode())
json.dump({'verts': len(v), 'index': int(f.size)}, open('figure.json', 'w')); print(len(v), len(f), len(blob))
