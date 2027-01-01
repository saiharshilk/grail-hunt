"""More shoes, bags, hats and accessories, same rules as props.py (front is -y, toes are +x,
hard goods stand on z = 0, "main" is painted, everything else is a flat colour slot).

  python tools/blender/props_more.py [names]
"""
import math
import os
import sys

import bpy
import bmesh  # only exists once bpy is loaded
import numpy as np
from mathutils import Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa
from props import OUT, add, atlas_object, cli, grid_faces, interp, mt, tube  # noqa

PI = math.pi
sin, cos = np.sin, np.cos


# ---------- building blocks ----------
def spline(P, n, closed=False):
    """Smooth curve through the points."""
    P = np.asarray(P, float)
    m = len(P)
    t = np.linspace(0, m if closed else m - 1, n, endpoint=not closed)
    i = np.minimum(t.astype(int), m - 1 if closed else m - 2)
    f = (t - i)[:, None]
    g = (lambda k: P[k % m]) if closed else (lambda k: P[np.clip(k, 0, m - 1)])
    a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
    return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f**2 + (3 * b - a - 3 * c + d) * f**3)


def even(P, n, closed=False):
    """Same curve, points at equal distances."""
    P = np.asarray(P, float)
    if closed:
        P = np.vstack([P, P[:1]])
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    t = np.linspace(0, s[-1], n, endpoint=not closed)
    return np.stack([np.interp(t, s, P[:, k]) for k in range(P.shape[1])], 1)


def curve(P, n, closed=False):
    return even(spline(P, n * 6, closed), n, closed)


def tangents(P, closed=False):
    T = np.roll(P, -1, 0) - np.roll(P, 1, 0) if closed else np.gradient(P, axis=0)
    return T / (np.linalg.norm(T, axis=1, keepdims=True) + 1e-12)


def unit(v):
    v = np.asarray(v, float)
    return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)


def loft(R, wrap=True, closed=False, caps=True):
    """Skin a stack of rings [n, m, 3]. closed joins the last ring to the first."""
    n, m = R.shape[:2]
    f = grid_faces(n, m, wrap=wrap)
    if closed:
        f += [((n - 1) * m + j, (n - 1) * m + (j + 1) % m, (j + 1) % m, j) for j in range(m if wrap else m - 1)]
    elif caps and wrap:
        f += [tuple(range(m))[::-1], tuple(range((n - 1) * m, n * m))]
    return R.reshape(-1, 3), f


def orient(v, f, ref=None):
    """Make faces point away from ref (a point, or one per vertex), or out of the closed volume."""
    v = np.asarray(v, float)
    s = 0
    for q in f:
        p = v[list(q)]
        n = sum(np.cross(p[i] - p[0], p[i + 1] - p[0]) for i in range(1, len(q) - 1))
        c = p.mean(0) - (v.mean(0) if ref is None else np.asarray(ref) if np.ndim(ref) == 1 else np.asarray(ref)[list(q)].mean(0))
        d = float(n @ c)
        s += d if ref is None else np.sign(d) * np.linalg.norm(n)
    return f if s > 0 else [q[::-1] for q in f]


def put(ps, vf, mat, uv=None, ref=None, mats=None, fm=None):
    v, f = vf
    v = np.asarray(v, float)
    uv = np.full((len(v), 2), .5) if uv is None else uv(v) if callable(uv) else uv
    ob = mesh_object("p", v, orient(v, f, ref), uv, mt(mat) if mat else None, mats=[mt(m) for m in mats] if mats else None, face_mats=fm)
    ps.append(ob)
    return ob


def split_uv(ps, vf, back, uvf, mat="main", ref=None, inner=None):
    """Painted surface with front and back pictures. back: 0/1 per face, uvf(i, b): UVs in 0..1 of that half.
    inner: faces for which this is true get the lining colour. ref as in orient(), "keep" trusts the winding."""
    V, F = vf
    V = np.asarray(V, float)
    F = F if isinstance(ref, str) else orient(V, F, ref)
    N = np.zeros_like(V)
    for f in F:
        p = V[list(f)]
        n = sum(np.cross(p[i] - p[0], p[i + 1] - p[0]) for i in range(1, len(f) - 1))
        N[list(f)] += n
    N = unit(N)
    ids, nv, uv, nf, fm = {}, [], [], [], []
    for k, f in enumerate(F):
        b = int(back[k])
        g = []
        for i in f:
            if (i, b) not in ids:
                ids[(i, b)] = len(nv)
                nv.append(i)
                a = uvf(i, b)
                uv.append(((min(.996, max(.004, a[0])) + b) * .5, min(1, max(0, a[1]))))
            g.append(ids[(i, b)])
        nf.append(g)
        fm.append(1 if inner is not None and inner[k] else 0)
    ob = mesh_object("p", V[nv], nf, uv, mats=[mt(mat), mt("inner")], face_mats=fm)
    ob.data.normals_split_custom_set_from_vertices([tuple(N[i]) for i in nv])
    ps.append(ob)
    return ob


def ribbon(A, B, t, closed=False, crown=0.0, nu=5, out=None, fat=6):
    """Padded strap between two edge curves. out: point (or one per step) the crown bulges away from. Returns rings."""
    A, B = np.asarray(A, float), np.asarray(B, float)
    M = (A + B) / 2
    S = (B - A) / 2
    N = unit(np.cross(tangents(M, closed), S))
    if out is not None:
        N *= np.where(((M - np.asarray(out)) * N).sum(1) < 0, -1, 1)[:, None]
    a = sin(np.linspace(-PI / 2, PI / 2, nu))
    h = t / 2 * np.sqrt(np.clip(1 - np.abs(a) ** fat, 0, 1))
    c = crown * (1 - a * a)
    prof = [(a[i], c[i] + h[i]) for i in range(nu)] + [(a[i], c[i] - h[i]) for i in range(nu - 2, 0, -1)]
    return np.stack([M + S * x + N * y for x, y in prof], 1)


def strip(path, side, w, t, closed=False, **k):
    """Flat strap of width w along a path; side is the width direction."""
    P = np.asarray(path, float)
    T = tangents(P, closed)
    S = np.broadcast_to(np.asarray(side, float), P.shape)
    S = unit(S - T * (S * T).sum(1, keepdims=True))
    w = (np.array([w(x) for x in np.linspace(0, 1, len(P))]) if callable(w) else np.full(len(P), w))[:, None]
    return ribbon(P - S * w / 2, P + S * w / 2, t, closed, **k)


def rrect(w, h, r, n=5):
    """Rounded rectangle, counter-clockwise, centred."""
    r = min(r, w / 2 - 1e-5, h / 2 - 1e-5)
    return np.array([(sx * (w / 2 - r) + r * math.cos(a0 + a), sz * (h / 2 - r) + r * math.sin(a0 + a))
                     for sx, sz, a0 in ((1, 1, 0), (-1, 1, PI / 2), (-1, -1, PI), (1, -1, 1.5 * PI)) for a in np.linspace(0, PI / 2, n)])


def plate(ps, c, w, h, t, mat, r=.004, tilt=0.0, bev=.0014, outline=None, n=4):
    """Rounded plate facing the front; tilt leans it back (radians)."""
    O = rrect(w, h, r, n) if outline is None else np.asarray(outline, float)
    R = []
    for d, y in ((bev, t / 2), (0, t / 2 - bev), (0, -t / 2 + bev), (bev, -t / 2)):
        k = 1 - d / (np.abs(O).max(0))
        R.append(np.c_[O[:, 0] * k[0], np.full(len(O), y), O[:, 1] * k[1]])
    v, f = loft(np.array(R))
    ca, sa = math.cos(tilt), math.sin(tilt)
    v = np.c_[v[:, 0], v[:, 1] * ca + v[:, 2] * sa, -v[:, 1] * sa + v[:, 2] * ca] + np.asarray(c)
    put(ps, (v, f), mat)


def rod(ps, path, r, mat, sides=7, closed=False):
    add(ps, tube([tuple(map(float, p)) for p in path], r, sides, closed), mat)


def buckle(ps, c, w, h, r=.0026, tilt=0.0, mat="metal", prong=True, corner=.006):
    """Frame buckle facing the front."""
    ca, sa = math.cos(tilt), math.sin(tilt)
    P = [(c[0] + x, c[1] + z * sa, c[2] + z * ca) for x, z in rrect(w, h, corner, 4)]
    rod(ps, P, r, mat, 6, closed=True)
    if prong:
        rod(ps, [(c[0], c[1] - r * .9, c[2] - h / 2 * ca), (c[0], c[1] - r * 1.6, c[2]), (c[0], c[1] - r * 1.1, c[2] + h / 2 * ca)], r * .72, mat, 6)


def ball(ps, c, r, mat, n=10, m=6, squash=1.0):
    a = np.linspace(0.02, PI - .02, m)
    b = np.linspace(0, 2 * PI, n, endpoint=False)
    R = np.array([[(r * math.sin(x) * math.cos(y), r * math.sin(x) * math.sin(y), r * squash * math.cos(x)) for y in b] for x in a]) + np.asarray(c)
    put(ps, loft(R), mat)


def weld(o):
    """Merge doubled points (picture seams, collapsed tips) so thinning out cannot open gaps. UVs live on corners and survive."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-6)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_area() < 1e-11], context="FACES_ONLY")
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bm.to_mesh(o.data)
    bm.free()
    if "custom_normal" in o.data.attributes:
        o.data.attributes.remove(o.data.attributes["custom_normal"])
    return o


def wrap_up(ps, name, low, fine=(), rough=(), double=None):
    """Join, shade and save. The shelf version is thinned out part by part to about `low` triangles, so small parts
    survive (a part's "keep" makes it lose less). `fine` parts are only in the close-up version, `rough` ones only
    on the shelf, `double` turns one shoe into two."""
    for o in ps:
        weld(o)
    fine = [*ps, *fine]
    ps = [*ps, *rough]
    tris = [sum(len(p.vertices) - 2 for p in o.data.polygons) for o in ps]
    keep = [o.get("keep", 1.0) for o in ps]
    want = lambda b: [min(t, max(t * min(1, b * k), min(t, 14))) for t, k in zip(tris, keep)]
    a, b = 0.0, 4.0
    for _ in range(30):
        m = (a + b) / 2
        a, b = (m, b) if sum(want(m)) < low else (a, m)
    lows = [duplicate_decimated(o, "low", w / t) for o, t, w in zip(ps, tris, want(a))]
    for o in rough:
        bpy.data.objects.remove(o)
    ob, lo = join(fine, name), join(lows, name + "_low")
    if double:
        ob, lo = double(ob, name), double(lo, name + "_low")
    for o in (ob, lo):
        bake_ao(o, samples=32, dist=.12, floor=.3)
    export(os.path.join(OUT, f"{name}.glb"), [ob, lo])
    print(f"{name}: {len(ob.data.vertices)} verts, low {sum(len(p.vertices) - 2 for p in lo.data.polygons)} tris", flush=True)


# ---------- shoes ----------
def plan(n, L, xs, w, heel=(.13, 2.2, .5), toe=(.80, 2.3, .5), bend=.006, waist=0.0):
    """Stations along the foot: t, x, half width and centre line (toes lean to the inside, +y)."""
    T = .5 - .5 * cos(PI * np.linspace(0, 1, n))
    W = interp(T, xs, w)
    k = np.clip((heel[0] - T) / heel[0], 0, 1)
    W = W * np.clip(1 - k ** heel[1], 0, 1) ** heel[2]
    k = np.clip((T - toe[0]) / (1 - toe[0]), 0, 1)
    W = W * np.clip(1 - k ** toe[1], 0, 1) ** toe[2]
    C = bend * np.clip((T - .4) / .6, 0, 1) ** 1.4 - waist * sin(np.clip((T - .15) / .5, 0, 1) * PI)
    return T, (T - .5) * L, W, C


def around(T, X, W, C):
    """The outline as one ring: heel, inner side, toe, outer side. Rows are x y t nx ny."""
    n = len(T)
    P = np.r_[np.c_[X, C + W], np.c_[X, C - W][n - 2:0:-1]]
    D = np.roll(P, -1, 0) - np.roll(P, 1, 0)
    N = unit(np.c_[-D[:, 1], D[:, 0]])
    return np.c_[P, np.r_[T, T[n - 2:0:-1]], N]


def slab(ps, O, levels, under="outsole", over="inner", dish=None, q=7, part=None):
    """Sole: levels are (outset, z or z(t), material of the band below). Bottom and top get a proper grid."""
    if part is not None:
        O = part
    K = len(O)
    N = K // 2 + 1
    t = O[:, 2]
    names = list(dict.fromkeys([under, over] + [l[2] for l in levels[1:]]))
    rings = []
    for d, z, _ in levels:
        zz = np.array([z(a) for a in t]) if callable(z) else np.full(K, z)
        rings.append(np.c_[O[:, 0] + O[:, 3] * d, O[:, 1] + O[:, 4] * d, zz])
    V, F, M = [r for r in rings], [], []
    for l in range(1, len(levels)):
        for k in range(K):
            a, b = (l - 1) * K + k, (l - 1) * K + (k + 1) % K
            F.append((a, a + K, b + K, b))
            M.append(names.index(levels[l][2]))
    off = K * len(levels)
    for r, m, up in ((rings[0], under, False), (rings[-1], over, True)):
        G = []
        for i in range(N):
            a, b = r[(K - i) % K], r[i]
            for u in np.linspace(-1, 1, q):
                p = a + (b - a) * (u + 1) / 2
                if up and dish:
                    p = p + np.array([0, 0, dish(t[i], u)])
                G.append(p)
        V.append(np.array(G))
        g = grid_faces(N, q, flip=up, off=off)
        F += g
        M += [names.index(m)] * len(g)
        off += len(G)
    V = np.vstack(V)
    ob = mesh_object("sole", V, F, np.c_[np.clip((V[:, 0] / .3) + .5, 0, 1), np.full(len(V), .5)], mats=[mt(m) for m in names], face_mats=M)
    ps.append(ob)
    # winding: the side bands face away from the centre line
    return ob


def pair(ps, name, low=2400, gap=.058, turn=.05):
    """A left and a right shoe. Build one with its outer side at -y."""
    def double(one, n):
        two = one.copy()
        two.data = one.data.copy()
        bpy.context.scene.collection.objects.link(two)
        two.data.transform(Matrix.Scale(-1, 4, (0, 1, 0)))
        two.data.flip_normals()
        for o, sg in ((one, -1), (two, 1)):
            o.location = (0, sg * gap, 0)
            o.rotation_euler = (0, 0, sg * turn)
        ob = join([one, two], n)
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        return ob

    wrap_up(ps, name, low // 2, double=double)


def slide():
    ps = []
    L = .275
    T, X, W, C = plan(34, L, [0, .15, .4, .62, .8, 1], [.036, .041, .041, .051, .053, .046], heel=(.16, 2.2, .5), toe=(.70, 2.3, .5))
    O = around(T, X, W, C)
    top = lambda t: .040 - .010 * t + .004 * max(0, t - .8) / .2
    toe = lambda t: .007 * max(0, (t - .75) / .25) ** 2
    slab(ps, O, [(-.005, toe, ""), (-.001, lambda t: .003 + toe(t), "outsole"), (.0005, lambda t: .010 + toe(t), "outsole"), (.0005, lambda t: .0101 + toe(t), "sole"),
                 (.002, lambda t: .018 + toe(t) * .6, "sole"), (.0015, lambda t: top(t) - .006, "sole"), (-.001, lambda t: top(t) - .0012, "sole"), (-.004, top, "sole"), (-.007, lambda t: top(t) - .0014, "inner")],
         dish=lambda t, u: -(1 - u * u) * (.006 * math.exp(-((t - .13) / .16) ** 2) + .0022))
    # one wide strap, padded, narrower towards the toes
    a = np.linspace(0, PI, 25)
    arc = lambda t, h, k: np.array([(X0(t) + k * math.sin(b) ** 1.5, c0(t) - math.copysign(abs(math.cos(b)) ** .72, math.cos(b)) * (w0(t) - .0068), top(t) - .016 + (h + .016) * math.sin(b) ** .78) for b in a])
    X0 = lambda t: (t - .5) * L
    w0 = lambda t: float(np.interp(t, T, W))
    c0 = lambda t: float(np.interp(t, T, C))
    A, B = arc(.43, .064, -.004), arc(.80, .046, .006)
    R = ribbon(A, B, .0085, crown=.004, nu=9, out=(.04, 0, .0))
    def uv(v):
        s = np.arctan2(np.maximum(0, v[:, 2] - .018), np.abs(v[:, 1])) / (PI / 2)
        return np.c_[v[:, 0] / L + .5, s]
    put(ps, loft(R), "main", uv)
    pair(ps, "slide", 2500, gap=.060)


def clog():
    ps = []
    L = .280
    T, X, W, C = plan(36, L, [0, .15, .4, .62, .8, 1], [.037, .042, .043, .052, .054, .048], heel=(.17, 2.2, .5), toe=(.68, 2.4, .5), bend=.008)
    O = around(T, X, W, C)
    top = lambda t: .040 - .008 * t
    toe = lambda t: .008 * max(0, (t - .75) / .25) ** 2
    slab(ps, O, [(-.004, toe, ""), (.0, lambda t: .002 + toe(t), "outsole"), (.0015, lambda t: .009 + toe(t), "outsole"), (.0006, lambda t: .0098 + toe(t), "sole"),
                 (.0022, lambda t: .020 + toe(t) * .5, "sole"), (.0022, lambda t: top(t) - .004, "sole"), (.0, top, "sole"), (-.004, lambda t: top(t) + .0002, "sole"), (-.007, lambda t: top(t) - .002, "inner")],
         dish=lambda t, u: -(1 - u * u) * (.007 * math.exp(-((t - .13) / .17) ** 2) + .003))
    # round closed front, open at the back, reaching higher over the instep
    n, m = 24, 27
    G, U = [], []
    for i in range(n):
        tau = i / (n - 1)
        t = .36 + .64 * (1 - (1 - tau) ** 1.7)
        w, c = float(np.interp(t, T, W)), float(np.interp(t, T, C))
        if t > .9:
            k = np.clip((t - .68) / .32, 0, 1)
            w = float(interp(np.array([t]), [0, .15, .4, .62, .8, 1], [.037, .042, .043, .052, .054, .048])[0]) * max(0, 1 - k**2.4) ** .5
        h = float(interp(np.array([t]), [.36, .5, .65, .8, 1], [.063, .061, .058, .054, .048])[0])
        k = np.clip((t - .72) / .28, 0, 1)
        h *= (1 - k**2.7) ** .5
        row = []
        for j in range(m):
            a = j / (m - 1) * PI
            s = math.sin(a)
            z0 = top(t) - .010
            row.append(((t - .5) * L - .010 * (1 - tau) ** 2 * s**2 + .016 * (1 - tau) ** 2 * (1 - s), c - math.copysign(abs(math.cos(a)) ** .74, math.cos(a)) * (w - .0022), z0 + (h + .010) * s**.80))
            U.append((min(1, max(0, row[-1][0] / L + .5)), min(a, PI - a) / (PI / 2)))
        G.append(row)
    G = np.array(G)
    f = grid_faces(n, m)
    mid = np.array([.03, 0, .03])
    put(ps, (G.reshape(-1, 3), f), "main", np.array(U), ref=mid)
    In = mid + (G[:18] - mid) * np.array([.985, .925, .90])
    In[0] = G[0] + (In[0] - G[0]) * .5
    o = put(ps, (In.reshape(-1, 3), grid_faces(18, m)), "inner", ref=mid)
    o.data.flip_normals()
    v, f = tube([tuple(p) for p in G[0]], .0031, 7)
    put(ps, (v, f), "main", lambda v: np.c_[np.clip(v[:, 0] / L + .5, 0, 1), np.full(len(v), .6)])
    # buckled strap over the instep
    lift = lambda j, d: d * min(1, .1 + min(j, m - 1 - j) * .45)
    rowat = lambda x, d: np.array([mid + (p - mid) * (1 + lift(j, d) / np.linalg.norm(p - mid)) for j, p in enumerate(np.array([[np.interp(x, G[:, j, 0], G[:, j, k]) for k in range(3)] for j in range(m)]))])
    A, B = rowat(-.0225, .0036), rowat(.0045, .0036)
    put(ps, loft(ribbon(A, B, .005, crown=.001, nu=5, out=mid)), "trim")
    j = 6
    c = (A[j] + B[j]) / 2
    nrm = unit(np.cross(B[j] - A[j], A[j + 1] - A[j - 1]))
    nrm *= np.sign(nrm @ (c - mid))
    ex, ez = unit(B[j] - A[j]), unit(A[j + 1] - A[j - 1])
    P = [c + nrm * .0045 + ex * x + ez * z for x, z in rrect(.038, .030, .007, 4)]
    rod(ps, P, .0026, "metal", 6, True)
    rod(ps, [c + nrm * .0045 - ez * .015, c + nrm * .0068, c + nrm * .0052 + ez * .015], .0018, "metal", 6)
    for q in (3, m - 4):
        c2 = (A[q] + B[q]) / 2
        n2 = unit(c2 - mid)
        ball(ps, c2 + n2 * .003, .0045, "metal", 9, 5)
    pair(ps, "clog", 2500, gap=.061)


def pump():
    ps = []
    L = .262
    H = .088
    T, X, W, C = plan(44, L, [0, .12, .35, .55, .70, .85, 1], [.027, .029, .025, .034, .038, .030, .018], heel=(.13, 2.0, .5), toe=(.70, 1.7, .72), bend=.007)
    # foot line: flat heel seat, steep arch, flat ball, slight toe spring
    base = lambda t: float(interp(np.array([t]), [0, .16, .30, .45, .58, .68, .85, 1], [H, H - .006, .066, .034, .012, .005, .005, .010])[0])
    O = around(T, X, W, C)
    slab(ps, O, [(-.004, lambda t: base(t) - .0002, ""), (.0008, lambda t: base(t) + .0008, "outsole"), (.0012, lambda t: base(t) + .004, "outsole"), (-.0005, lambda t: base(t) + .0055, "outsole"), (-.004, lambda t: base(t) + .006, "inner")], q=5)
    th = .655
    T = np.unique(np.r_[T[np.abs(T - th) > .02], th - np.array([.0, .0012, .005, .011, .020, .031]), th + .015, th + .03])
    P = plan(400, L, [0, .12, .35, .55, .70, .85, 1], [.027, .029, .025, .034, .038, .030, .018], heel=(.13, 2.0, .5), toe=(.70, 1.7, .72), bend=.007)
    X, W, C = (np.interp(T, P[0], q) for q in P[1:])
    n, m = len(T), 12
    zb = np.array([base(t) + .003 for t in T])
    # top line: low at the sides, up at the heel, a round throat over the toes
    open_ = np.where(T < th, np.sqrt(np.clip(1 - np.clip((T - .36) / (th - .36), 0, 1) ** 2.6, 0, 1)), 0) * .93
    ze = np.where(T < th, interp(T, [0, .08, .3, .5, th], [.050, .047, .030, .025, .036]), interp(T, [th, .75, .87, 1], [.036, .034, .025, .018]))
    k = np.clip((T - .78) / .22, 0, 1)
    ze = ze * (1 - k**2.8) ** .55
    sides, inn = [], []
    U = []
    for i in range(n):
        ae = math.acos(min(1, open_[i]) ** (1 / .72)) if open_[i] > 0 else PI / 2
        hh = ze[i] / math.sin(ae) ** .82
        row = []
        for j in range(m):
            a = j / (m - 1) * ae
            row.append((X[i], W[i] * math.cos(a) ** .72 if a < PI / 2 - 1e-6 else 0, zb[i] + hh * math.sin(a) ** .82))
        sides.append(row)
    G = np.array(sides)
    arc = np.r_[np.zeros((1, n)), np.cumsum(np.linalg.norm(np.diff(G, axis=1), axis=2), 1).T].T
    uv = np.c_[np.repeat(T, m), (arc / arc.max()).ravel()]
    kt = int(np.searchsorted(T, th))
    core = np.c_[X, C * 0, zb + .012]
    for sg in (1, -1):
        P = G * np.array([1, sg, 1]) + np.array([0, 1, 0]) * C[:, None, None]
        put(ps, (P.reshape(-1, 3), grid_faces(n, m)), "main", uv, ref=np.repeat(core + np.c_[C * 0, C, C * 0], m, 0))
        q = kt + 5
        I = P[:q].copy()
        I[:, :, 1] = C[:q, None] + sg * np.maximum(0, np.abs(P[:q, :, 1] - C[:q, None]) - .0026)
        I[:, :, 0] += (.0028 * np.clip((.1 - T[:q]) / .1, 0, 1))[:, None]
        I[:, :, 2] -= .0022 * np.linspace(0, 1, m) * (np.arange(q) >= kt - 2)[:, None]
        put(ps, (I.reshape(-1, 3), grid_faces(q, m)), "inner", ref=np.repeat((core + np.c_[C * 0, C, C * 0])[:q], m, 0)).data.flip_normals()
    skin = [join(ps[-4::2], "skin"), join(ps[-3::2], "lining")]
    del ps[-4:]
    ps += skin
    e = G[:kt + 1, -1]
    loop = np.r_[e, (e * np.array([1, -1, 1]))[::-1][1:-1]]
    loop[:, 1] += np.interp(loop[:, 0], X, C)
    v, f = tube([tuple(p) for p in loop], .0021, 7, closed=True)
    put(ps, (v, f), "main", lambda v: np.c_[np.clip(v[:, 0] / L + .5, 0, 1), np.full(len(v), .6)])
    # sculpted heel
    R = []
    for s in np.linspace(0, 1, 8):
        z = .0045 + (H - .0055) * (1 - s)
        g = (1 - s) ** 2.4
        rx, ry = .0078 + .023 * g, .0078 + .0195 * g
        cx = X[0] + .019 + .014 * g - .003 * math.sin(s * PI)
        R.append([(cx + rx * math.cos(b), ry * math.sin(b), z + (.0 if s else .003) - (.010 * max(0, math.cos(b)) * g)) for b in np.linspace(0, 2 * PI, 18, endpoint=False)])
    put(ps, loft(np.array(R)), "sole")["keep"] = 3.0
    tip = np.array(R[-1])
    c = tip.mean(0)
    put(ps, loft(np.array([c + (tip - c) * 1.06 + [0, 0, .0015], c + (tip - c) * 1.08 + [0, 0, -.0035], c + (tip - c) * .95 + [0, 0, -.0045]])), "outsole")
    pair(ps, "pump", 2500, gap=.047, turn=.06)


def sock(ps, B, F, w, egg, n, m=28, e=.86, top=None, split=None, UL=.33, UZ=.30, x0=0.0, lining=.5):
    """Boot upper as one tube: down the shaft, round the heel and out to the toe.
    B and F are the back/bottom and front/top profile points of each key ring, w the half width."""
    K = np.c_[np.asarray(B, float), np.asarray(F, float), np.asarray(w, float), np.asarray(egg, float)]
    K = spline(K, n)
    th = np.linspace(0, 2 * PI, m, endpoint=False)
    c, s = cos(th), sin(th)
    ce, se = np.sign(c) * np.abs(c) ** e, np.sign(s) * np.abs(s) ** e
    R, U, mids = [], [], []
    for i, (bx, bz, fx, fz, wi, eg) in enumerate(K):
        wi = max(0, wi)
        foot = np.clip((i / (n - 1) - .34) / .14, 0, 1)
        sy = np.where(c < 0, np.sign(s) * np.abs(s) ** (e - .42 * foot), se)
        P = np.c_[(bx + fx) / 2 + (fx - bx) / 2 * ce, -wi * sy * (1 - eg * c), (bz + fz) / 2 + (fz - bz) / 2 * ce]
        if top:
            P[:, 2] += top(i / (n - 1), P[:, 1] / (wi + 1e-9))
        ax = unit(np.array([fx - bx, fz - bz]) + 1e-9)
        lat = (wi - np.abs(P[:, 1])) * np.sign(c)
        U.append(np.c_[(P[:, 0] + ax[0] * lat - x0) / UL, (P[:, 2] + ax[1] * lat) / UZ])
        mids.append(np.repeat([[(bx + fx) / 2, 0, (bz + fz) / 2]], m, 0))
        R.append(P)
    if not split:  # close the toe
        R.append(np.repeat([R[-1].mean(0) + [.0012, 0, 0]], m, 0))
        U.append(U[-1])
        mids.append(mids[-1])
    R, U, mids = np.array(R), np.array(U), np.array(mids)
    if split:
        R = split(R, K, th)
    put(ps, loft(R, caps=False), "main", np.clip(U.reshape(-1, 2), 0, 1), ref=mids.reshape(-1, 3))
    q = int(n * lining)
    I = mids[:q] + (R[:q] - mids[:q]) * np.array([.93, .93, 1])
    I[1:, :, 2] -= .001
    I[0] = mids[0] + (R[0] - mids[0]) * [.975, .975, 1]
    v, f = loft(I, caps=False)
    f = orient(v, f, mids[:q].reshape(-1, 3))
    f.append(tuple(range((q - 1) * m, q * m)))
    o = mesh_object("in", v, [x[::-1] for x in f[:-1]] + [f[-1]], [(.5, .5)] * len(v), mt("inner"))
    ps.append(o)
    return R, K


def cowboyboot():
    ps = []
    B = [(-.142, .305), (-.138, .25), (-.130, .19), (-.125, .135), (-.128, .090), (-.131, .058), (-.112, .044), (-.055, .036), (.000, .022), (.045, .013), (.085, .010), (.120, .0135), (.145, .020), (.1545, .0245)]
    F = [(-.012, .305), (-.014, .25), (-.024, .195), (-.028, .150), (-.010, .124), (.012, .108), (.030, .096), (.050, .084), (.070, .073), (.092, .063), (.115, .052), (.136, .042), (.150, .0335), (.1555, .0265)]
    w = [.057, .055, .049, .043, .040, .038, .038, .037, .041, .046, .043, .030, .0165, .004]
    egg = [0, 0, 0, 0, .02, .06, .12, .18, .22, .24, .22, .16, .1, 0]
    rise = lambda k, y: .036 * max(0, 1 - k / .22) ** 1.5 * (np.abs(y) ** 1.6 - .55)
    R, K = sock(ps, B, F, w, egg, 46, top=rise, UL=.335, UZ=.325, x0=-.168, lining=.42)
    rod(ps, R[0], .0034, "trim", 7, True)
    ps[-1]["keep"] = 1.8
    # side seam piping and pull straps
    m = R.shape[1]
    for j, sg in ((m // 4, -1), (3 * m // 4, 1)):
        side = R[:, :m // 2 + 1] if sg < 0 else np.roll(R[:, ::-1], 1, 1)[:, :m // 2 + 1]
        seam = []
        for q in side[1:]:
            xw = float(np.interp(q[m // 4, 2], [.05, .12, .19, .30], [-.088, -.082, -.077, -.077]))
            o_ = np.argsort(q[:, 0])
            g = [float(np.interp(xw, q[o_, 0], q[o_, c])) for c in (1, 2)]
            if q[:, 0].min() < xw < q[:, 0].max() and (not seam or g[1] < seam[-1][2] - .002) and g[1] > .047:
                seam.append((xw, g[0] + sg * .0003, g[1]))
        rod(ps, seam, .0019, "trim", 5)
        x, y, z = R[0, j]
        y = abs(y)
        path = curve([(x, sg * (y + .004), z - .060), (x, sg * (y + .0055), z - .025), (x, sg * (y + .005), z + .006), (x, sg * (y - .001), z + .015), (x, sg * (y - .008), z + .006), (x, sg * (y - .009), z - .03)], 16)
        put(ps, loft(strip(path, (1, 0, 0), .024, .0035)), "trim")
    # welted sole and stacked heel
    L = .287
    T, X, W, C = plan(38, L, [0, .14, .32, .5, .66, .80, .9, 1], [.036, .038, .034, .040, .0455, .036, .024, .012], heel=(.12, 2.2, .5), toe=(.86, 1.9, .55), bend=0)
    X = X + .0105
    O = around(T, X, W, C)
    zb = lambda t: float(interp(np.array([t]), [0, .22, .36, .5, .65, .8, 1], [.040, .038, .028, .013, .006, .006, .013])[0])
    slab(ps, O, [(-.002, zb, ""), (.003, lambda t: zb(t) + .001, "outsole"), (.0035, lambda t: zb(t) + .0055, "outsole"), (.0035, lambda t: zb(t) + .0056, "sole"), (.0025, lambda t: zb(t) + .009, "sole"), (-.004, lambda t: zb(t) + .0098, "sole")], over="sole", q=5)
    hx = T < .27
    N = len(T)
    side = [(X[i], W[i]) for i in range(N) if hx[i]]
    xe = side[-1][0] + .004
    ringp = np.array([(x, y) for x, y in side] + [(xe, y) for y in np.linspace(side[-1][1], -side[-1][1], 7)[1:-1]] + [(x, -y) for x, y in side[::-1][:-1]])
    cen = np.array([ringp[:, 0].mean(), 0])
    Rg = []
    for s in np.linspace(0, 1, 9):
        k = 1.05 - .16 * s + (.012 if int(s * 8) % 2 else 0)
        zz = .0405 * (1 - s)
        Rg.append(np.c_[cen + (ringp - cen) * k + [(.004) * s, 0], np.full(len(ringp), zz) if s else [zb((x - .0105) / L + .5) + .001 for x in ringp[:, 0]]])
    put(ps, loft(np.array(Rg)), "outsole")
    pair(ps, "cowboyboot", 2500, gap=.066, turn=.05)


def tabi():
    ps = []
    B = [(-.108, .185), (-.108, .155), (-.106, .125), (-.110, .098), (-.113, .078), (-.100, .066), (-.055, .056), (-.010, .032), (.030, .015), (.060, .011), (.090, .010), (.115, .012), (.133, .015)]
    F = [(-.016, .185), (-.018, .158), (-.018, .135), (-.004, .120), (.012, .108), (.026, .096), (.044, .080), (.062, .066), (.078, .055), (.092, .049), (.108, .044), (.122, .037), (.134, .026)]
    w = [.043, .041, .038, .037, .0365, .036, .0355, .037, .042, .044, .0435, .041, .036]
    egg = [0, 0, 0, .02, .05, .08, .12, .18, .20, .20, .18, .14, .1]
    ys, xc = .012, .082  # where the big toe splits off, and how deep
    TIP = {-1: .148, 1: .154}  # outer lobe, big toe

    def lobes(x, sg):
        """Half width and centre of a toe lobe at x."""
        k = np.clip((x - xc) / (TIP[sg] - xc), 0, 1)
        lo, hi = (ys + .0042 * min(1, k * 5) ** .5, .0445 - .004 * k) if sg > 0 else (-.046 + .004 * k, ys - .0042 * min(1, k * 5) ** .5)
        c, h = (lo + hi) / 2, (hi - lo) / 2
        r = max(0, 1 - np.clip((k - .35) / .65, 0, 1) ** 2.6) ** .5
        return c, h * r

    def split(R, K, th):
        n, m = R.shape[:2]
        R = R.copy()
        s0 = next(i for i in range(n) if K[i, 0] > .030)
        x0 = (K[s0, 0] + K[s0, 2]) / 2
        for i in range(s0, n):
            f = (i - s0) / (n - 1 - s0)
            bl = np.clip(f / .5, 0, 1)
            bl = bl * bl * (3 - 2 * bl)
            for j in range(m):
                sg = -1 if j <= m // 2 else 1
                b = 2 * PI * ((j if j < m // 2 else m - j) - 1) / (m // 2 - 2)
                x = x0 + (TIP[sg] - x0) * (1 - (1 - f) ** 1.5)
                k = np.clip((x - xc) / (TIP[sg] - xc), 0, 1)
                zt = .060 - .013 * f
                zlo = .013 + .004 * f
                hz = (zt - zlo) / 2 * max(0, 1 - np.clip((k - .45) / .55, 0, 1) ** 2.8) ** .5
                c, h = lobes(max(x, xc), sg)
                zc = zlo + (zt - zlo) / 2 - .004 * k
                y = c - sg * h * math.copysign(abs(math.cos(b)) ** (.8 if math.sin(b) > 0 else .42), math.cos(b))
                q = np.array([x, y, zc + hz * math.copysign(abs(math.sin(b)) ** .8, math.sin(b))])
                if j in (0, m // 2):
                    q = np.array([min(x, xc + .003), ys, zc])
                base = R[s0, j] * (1 - f) + R[i, j] * f
                base[0] = x + (R[s0, j, 0] - x0) * (1 - bl)
                R[i, j] = base * (1 - bl) + q * bl
        return R

    R, K = sock(ps, B, F, w, egg, 48, m=32, split=split, UL=.292, UZ=.188, x0=-.150, lining=.3)
    rod(ps, R[0], .0028, "main", 7, True)
    ps[-1]["keep"] = 2.0
    # sole follows the split
    n = 30
    x = np.r_[np.linspace(-.114, -.085, 7), np.linspace(-.075, .060, 12)]
    wb = lambda q: float(interp(np.array([q]), [-.114, -.09, -.05, -.01, .03, .06, .085], [.034, .0365, .0335, .0330, .0385, .0420, .0440])[0]) * max(0, 1 - np.clip((-.088 - q) / .027, 0, 1) ** 2.2) ** .5
    zb = lambda q: float(interp(np.array([q]), [-.116, -.075, -.045, -.015, .02, .05, .10, .155], [.063, .061, .052, .034, .013, .006, .005, .010])[0])
    big = [(TIP[1] - (TIP[1] - xc) * (1 - k) ** 1.6, 1) for k in np.linspace(0, 1, 12)]
    small = [(TIP[-1] - (TIP[-1] - xc) * (1 - k) ** 1.6, -1) for k in np.linspace(0, 1, 12)]
    pts = [(q, wb(q)) for q in x]
    pts += [(q, lobes(q, s)[0] + lobes(q, s)[1]) for q, s in big] + [(q, lobes(q, s)[0] - lobes(q, s)[1]) for q, s in big[::-1][1:-1]]
    pts += [(xc - .002, ys)]
    pts += [(q, lobes(q, s)[0] + lobes(q, s)[1]) for q, s in small[1:]] + [(q, lobes(q, s)[0] - lobes(q, s)[1]) for q, s in small[::-1][1:]]
    pts += [(q, -wb(q) * 1.02) for q in x[::-1][:-1]]
    P = np.array(pts)
    D = np.roll(P, -1, 0) - np.roll(P, 1, 0)
    N = unit(np.c_[-D[:, 1], D[:, 0]])
    z = np.array([zb(q) for q in P[:, 0]])
    Rg = [np.c_[P + N * d, z + h] for d, h in ((-.002, 0), (.0008, .001), (.0012, .005), (.0008, .0085), (-.003, .0095))]
    k = len(P)
    for q, mat in ((slice(0, 3), "outsole"), (slice(2, 5), "sole")):
        v, f = loft(np.array(Rg[q]), caps=False)
        f = orient(v, f, np.repeat([[0, 0, .03]], len(v), 0))
        f.append(tuple(range(k)) if mat == "outsole" else tuple(range(2 * k, 3 * k))[::-1])
        ps.append(mesh_object("sole", v, f, [(.5, .5)] * len(v), mt(mat)))
    # cylinder heel
    R2 = [[(-.085 + r * math.cos(b), r * math.sin(b), zz + (.0035 if zz > .05 else 0)) for b in np.linspace(0, 2 * PI, 24, endpoint=False)] for r, zz in ((.0245, 0), (.0262, .0012), (.0262, .0055), (.0262, .0056), (.0262, .0605))]
    v, f = loft(np.array(R2))
    f = f[:-1]  # the top is inside the sole
    put(ps, (v, f), None, mats=["sole", "outsole"], fm=[1 if i < 48 else 0 for i in range(len(f))])["keep"] = 99.0
    # hook closures up the back
    for q in range(4):
        i = int(np.argmin(np.abs(R[:20, 11, 2] - (.168 - q * .021))))
        g = R[i, 9:13]
        o_ = unit((g[1] + g[2]) / 2 - np.array([(K[i, 0] + K[i, 2]) / 2, 0, g[1][2]]))
        put(ps, loft(strip(curve(g[:3] + o_ * .0012, 6), (0, 0, 1), .0085, .0034)), "metal")
    pair(ps, "tabi", 2500, gap=.060, turn=.05)


# ---------- bags ----------
class Bag:
    """Soft body with the given front outline (x, z). hf(x, z) is how far the front bulges out."""

    def __init__(self, ps, O, c, depth, pic, p=4.0, q=2.2, n=9, build=True):
        self.O, self.c, self.d, self.p, self.q = np.asarray(O, float), np.asarray(c, float), depth, p, q
        r = self.O - self.c
        a = np.arctan2(r[:, 1], r[:, 0])
        k = np.argsort(a)
        self.a, self.r = a[k], np.linalg.norm(r, axis=1)[k]
        if not build:
            return
        K = len(self.O)
        t = [math.sin(x) for x in np.linspace(0, PI / 2, n + 1)][1:]
        V = [(self.c[0], -depth / 2, self.c[1])]
        for s in t[:-1]:
            V += [(x, -depth / 2 * self.prof(s), z) for x, z in self.c + r * s]
        V += [(x, 0, z) for x, z in self.O]
        for s in t[-2::-1]:
            V += [(x, depth / 2 * self.prof(s), z) for x, z in self.c + r * s]
        V.append((self.c[0], depth / 2, self.c[1]))
        rows = (len(V) - 2) // K
        F = [(0, 1 + (j + 1) % K, 1 + j) for j in range(K)] + grid_faces(rows, K, off=1, wrap=True)
        F += [(len(V) - 1, 1 + (rows - 1) * K + j, 1 + (rows - 1) * K + (j + 1) % K) for j in range(K)]
        V = np.array(V)
        ps.append(atlas_object("body", V, orient(V, F), pic[0] / 2, pic[1], mt("main")))

    def prof(self, s):
        return max(0, 1 - abs(s) ** self.p) ** (1 / self.q)

    def hf(self, x, z):
        r = np.array([x, z]) - self.c
        d = np.linalg.norm(r)
        return self.d / 2 * self.prof(min(1, d / np.interp(math.atan2(r[1], r[0]), self.a, self.r, period=2 * PI)))

    def flap(self, ps, O, c, pic, lift=.004, thick=.0035, mat="main", n=8):
        """A panel lying on the front."""
        O, c = np.asarray(O, float), np.asarray(c, float)
        K = len(O)
        V = [(c[0], -self.hf(*c) - lift - thick, c[1])]
        rows = [math.sin(x) for x in np.linspace(0, PI / 2, n + 1)][1:]
        for s in rows:
            V += [(x, -self.hf(x, z) - lift - thick * (1 if s < .999 else .75), z) for x, z in c + (O - c) * s]
        V += [(x, -self.hf(x, z) - lift * .2, z) for x, z in c + (O - c) * .997]
        V = np.array(V)
        F = [(0, 1 + (j + 1) % K, 1 + j) for j in range(K)] + grid_faces(len(rows) + 1, K, off=1, wrap=True)
        put(ps, (V, F), mat, lambda v: np.c_[np.clip((v[:, 0] / pic[0] + .5), .004, .996) * .5, np.clip(v[:, 2] / pic[1], 0, 1)], ref=np.array([c[0], .2, c[1]]))


def saddle():
    ps = []
    pic = (.26, .20)
    O = curve([(-.098, .182), (-.045, .174), (.025, .180), (.088, .197), (.118, .192), (.1295, .160), (.124, .110), (.095, .058), (.045, .020), (-.015, .003), (-.070, .004), (-.112, .035), (-.1295, .090), (-.124, .150)], 60, True)
    b = Bag(ps, O, (0, .098), .070, pic, p=5, q=2.4)
    F = curve([(-.099, .185), (-.045, .177), (.025, .183), (.089, .200), (.120, .194), (.1315, .160), (.122, .126), (.088, .108), (.048, .088), (.012, .056), (-.028, .032), (-.074, .034), (-.110, .062), (-.1305, .110), (-.126, .155)], 60, True)
    b.flap(ps, F, (-.02, .13), pic, lift=.004, thick=.004)
    e = [(x, -b.hf(x, z) - .0072, z) for x, z in F]
    rod(ps, e, .0024, "trim", 6, True)
    # hanging stirrup
    x, z = -.045, .062
    y = -b.hf(x, z) - .012
    put(ps, loft(strip(curve([(x, y + .004, z + .035), (x, y - .001, z + .015), (x, y - .002, z - .012), (x, y - .001, z - .030)], 10), (1, 0, 0), .019, .004)), "trim")
    d = [(-.019, .017), (.004, .017), (.016, .010), (.020, 0), (.016, -.010), (.004, -.017), (-.019, -.017)]
    zc = z - .046
    rod(ps, [(x + q[1] * 1.0, y - .004, zc - q[0]) for q in curve(d, 26, True)], .0036, "metal", 7, True)
    # short strap on big side rings
    for s, zt in ((-1, .172), (1, .186)):
        xx = s * (.112 if s < 0 else .110)
        rod(ps, [(xx + .015 * math.cos(a), -.004, zt + .010 + .019 * math.sin(a)) for a in np.linspace(0, 2 * PI, 18, endpoint=False)], .0034, "metal", 7, True)
    P = curve([(-.113, -.004, .198), (-.106, -.002, .25), (-.066, 0, .318), (0, 0, .345), (.068, 0, .325), (.106, -.002, .262), (.111, -.004, .212)], 34)
    N = unit(np.cross(tangents(P), (0, 1, 0)))
    put(ps, loft(strip(P, np.array([0, .80, 0]) + N * .6, .026, .0055, crown=.001)), "trim")
    wrap_up(ps, "saddle", 2100)


def messenger():
    ps = []
    pic = (.38, .28)
    O = rrect(.38, .28, .045, 6)
    O = even(O, 72, True) + [0, .14]
    O[:, 1] -= .007 * np.clip((O[:, 1] - .2) / .08, 0, 1) * (1 - (O[:, 0] / .19) ** 2)
    b = Bag(ps, O, (0, .14), .115, pic, p=5, q=2.3, n=9)
    f = rrect(.384, .195, .040, 6)
    f = even(f, 72, True) + [0, .1865]
    f[:, 1] -= .007 * np.clip((f[:, 1] - .2) / .08, 0, 1) * (1 - (f[:, 0] / .19) ** 2)
    b.flap(ps, f, (0, .175), pic, lift=.005, thick=.004)
    e = [(x, -b.hf(x, z) - .0088, z) for x, z in np.roll(f, -next(i for i in range(len(f)) if f[i - 1, 1] >= .262 > f[i, 1]), 0) if z < .262]
    rod(ps, e, .0026, "trim", 6)
    for x in (-.095, .095):
        zs = np.linspace(.222, .042, 18)
        p = np.array([(x, -b.hf(x, z) - (.0125 if z > .095 else .0125 - .007 * min(1, (.095 - z) / .02)), z) for z in zs])
        put(ps, loft(strip(p, (1, 0, 0), .030, .0045)), "trim")
        z = .118
        buckle(ps, (x, -b.hf(x, z) - .0165, z), .042, .034, .0031, tilt=.05)
        put(ps, loft(strip(np.array([(x, -b.hf(x, q) - .0195, q) for q in (.094, .098, .102)]), (1, 0, 0), .035, .004)), "trim")
    for s in (-1, 1):
        put(ps, loft(strip(np.array([(s * .178, 0, .20), (s * .188, 0, .225), (s * .190, 0, .25), (s * .186, 0, .275)]), (0, 1, 0), .034, .005)), "trim")
        rod(ps, [(s * .184 + a, 0 + b_, .283) for a, b_ in rrect(.012, .046, .005, 3)], .0028, "metal", 6, True)
        rod(ps, [(s * .184, .023 * math.cos(a), .283 + .014 * max(0, math.sin(a)) - .001) for a in np.linspace(0, 2 * PI, 14, endpoint=False)], .0028, "metal", 6, True)
    P = curve([(-.185, 0, .282), (-.188, 0, .36), (-.165, .004, .47), (-.09, .008, .560), (0, .010, .588), (.09, .008, .560), (.165, .004, .47), (.188, 0, .36), (.185, 0, .282)], 46)
    N = unit(np.cross(tangents(P), (0, 1, 0)))
    tw = np.interp(np.linspace(0, 1, 46), [0, .18, .82, 1], [0, .85, .85, 0])[:, None]
    put(ps, loft(strip(P, np.array([[0, 1, 0]]) * (1 - tw * .35) + N * tw, .034, .0042)), "trim")
    wrap_up(ps, "messenger", 2300)


def beltbag():
    ps = []
    pic = (.30, .14)
    a = np.linspace(0, 2 * PI, 60, endpoint=False)
    ox = .15 * np.sign(cos(a)) * np.abs(cos(a)) ** .74
    oz = .07 + .07 * np.sign(sin(a)) * np.abs(sin(a)) ** .62
    O = np.c_[ox, oz]
    O[:, 1] += .004 * np.clip(oz - .07, 0, 1) / .07 * 0
    b = Bag(ps, O, (0, .07), .090, pic, p=3.2, q=2.1, n=9)
    # piping round the front panel, a front pocket, zips
    f = np.c_[.112 * np.sign(cos(a)) * np.abs(cos(a)) ** .66, .054 + .042 * np.sign(sin(a)) * np.abs(sin(a)) ** .55]
    b.flap(ps, f, (0, .054), pic, lift=.007, thick=.009)
    zip_ = lambda pts, o: np.array([(x, -b.hf(x, z) - o, z) for x, z in pts])
    P = zip_([(x, .112 - .9 * x * x) for x in np.linspace(-.118, .118, 26)], .0005)
    put(ps, loft(strip(P, (0, .35, 1), .017, .0036)), "trim")
    rod(ps, P + [0, -.0024, .0], .0026, "metal", 6)
    c = P[21] + [0, -.006, 0]
    plate(ps, c, .013, .011, .006, "metal", r=.003)
    plate(ps, c + [0, -.004, -.017], .008, .024, .003, "metal", r=.003, tilt=-.15)
    # waist strap: loops up behind and buckles in the middle
    P = curve([(-.128, .004, .066), (-.147, .008, .078), (-.158, .018, .108), (-.146, .036, .158), (-.100, .056, .203), (-.045, .066, .221), (0, .068, .2245), (.045, .066, .221), (.100, .056, .203), (.146, .036, .158), (.158, .018, .108), (.147, .008, .078), (.128, .004, .066)], 48)
    N = unit(np.cross(tangents(P), (0, -1, .25)))
    put(ps, loft(strip(P, N, lambda s: .032 + .022 * max(0, 1 - min(s, 1 - s) / .14), .0045)), "trim")
    ct = P[24]
    plate(ps, ct + [0, -.006, -.001], .058, .037, .011, "metal", r=.009, tilt=.2, bev=.003)
    plate(ps, ct + [0, -.0125, -.0015], .020, .020, .004, "inner", r=.005, tilt=.2)
    for s in (-1, 1):
        plate(ps, ct + [s * .036, -.004, -.0005], .010, .040, .009, "metal", r=.003, tilt=.2)
    wrap_up(ps, "beltbag", 2100)


def handbag():
    ps = []
    pic = (.32, .23)
    H = .23
    hw = lambda z: .160 - .026 * (z / H) ** 1.0
    hd = lambda z: .072 - .040 * (z / H) ** 1.15
    R = []
    for d, z in ((.016, .0), (.006, .0012), (.0012, .005), (0, .012), (0, .05), (0, .09), (0, .13), (0, .17), (0, .205), (0, .221), (.003, .2275), (.010, .23)):
        o = rrect(2 * (hw(z) - d), 2 * (hd(z) - d), .016, 5)
        o = np.r_[o[:5], [(0, o[4, 1])], o[5:10], [(o[9, 0], 0)], o[10:15], [(0, o[14, 1])], o[15:20], [(o[19, 0], 0)]]
        bow = .006 * math.sin(PI * z / H)
        o[:, 1] += np.sign(o[:, 1]) * bow * (1 - (o[:, 0] / hw(z)) ** 2)
        R.append(np.c_[o, np.full(len(o), z)])
    v, f = loft(np.array(R), caps=False)
    m = len(R[0])
    rows = len(R)
    # caps as strips, front and back halves separate
    v, f = list(v), f
    f = orient(np.array(v), f, np.repeat([[0, 0, .1]], len(v), 0))
    def cap(k, up):
        i0 = k * m
        half = [list(range(11, 24)) + [23], list(range(0, 12)) + [23]]
        a, b_ = i0 + 11, i0 + 23
        for h in ([i0 + i for i in range(11, 24)], [i0 + 23] + [i0 + i for i in range(0, 12)]):
            f.append(tuple(h if up else h[::-1]))
    cap(rows - 1, True)
    cap(0, False)
    v = np.array(v)

    def fold(i, b):
        x, y, z = v[i]
        if abs(x) > hw(z) - .012 and abs(y) < hd(z):
            x = math.copysign(hw(z) - (hd(z) - abs(y)) * .9, x)
        return (1 + (-x if b else x) / .16) / 2, z / H

    split_uv(ps, (v, f), [int(v[list(q), 1].mean() > 0) for q in f], fold, ref="keep")

    def front(x, z, r=.016):
        d = max(0, abs(x) - (hw(z) - r))
        return -(hd(z) - r + math.sqrt(max(0, r * r - d * d)) + .006 * math.sin(PI * min(1, z / H)) * (1 - min(1, abs(x) / hw(z)) ** 2))
    # flap with two notches for the handles, folded over the top
    xs = np.r_[np.linspace(-1, -.90, 5)[:-1], np.linspace(-.90, .90, 33), np.linspace(.90, 1, 5)[1:]]
    lower = lambda x: .148 - .012 * (1 - abs(x) ** 4) + (.040 * np.exp(-((abs(x) - .50) / .075) ** 6))
    top = [(.2300, .0085, None), (.2314, .0115, None), (.2314, .0105, .009), (.2305, .004, .0008), (.2262, .0004, -.0042)]
    G = [np.array([(x * (hw(z) - d + .001), hd(z) - d if y is None else front(x * hw(z), z) + y, z) for x in xs]) for z, d, y in top]
    for q in np.linspace(0, 1, 8)[1:]:
        G.append(np.array([(x * (hw(z) + .001), front(x * hw(z), z) - .0045, z) for x in xs for z in [.2262 - (.2262 - lower(x)) * q]]))
    G = np.array(G)
    u = lambda v: np.c_[np.clip(v[:, 0] / pic[0] + .5, .004, .996) * .5, np.clip(v[:, 2] / H, 0, 1)]
    put(ps, (G.reshape(-1, 3), grid_faces(len(G), len(xs))), "main", u, ref=(0, .1, .16))
    put(ps, tube([tuple(p) for p in np.r_[G[4:, 0], G[-1], G[4:, -1][::-1]] + [0, .0014, 0]][:], .0025, 6), "main", u)
    # belt, plates and turn lock
    z = .168
    P = np.array([(x * (hw(z) + .0005), front(x * hw(z), z) - .0085, z) for x in np.linspace(-.94, .94, 25)])
    put(ps, loft(strip(P, (0, 0, 1), .019, .004)), "trim")
    for s in (-1, 1):
        plate(ps, (s * .052, front(.052, z) - .0125, z), .026, .021, .004, "metal", r=.004)
        ball(ps, (s * .052, front(.052, z) - .0145, z), .0032, "metal", 8, 5)
    plate(ps, (0, front(0, z) - .012, z), .034, .025, .005, "metal", r=.006)
    plate(ps, (0, front(0, z) - .018, z), .007, .020, .008, "metal", r=.003)
    # padlock
    zc = .128
    y = front(0, zc) - .013
    plate(ps, (0, y, zc), .021, .023, .009, "metal", r=.004, bev=.002)
    rod(ps, [(.0068 * math.cos(a), y - .001, zc + .013 + .014 * math.sin(a)) for a in np.linspace(0, PI, 12)], .0021, "metal", 6)
    # rolled handles, front and back
    for s in (-1, 1):
        yf = s * -front(.07, .16)
        up = [(-.075, .150), (-.075, .185), (-.073, .235), (-.062, .285), (-.034, .322), (0, .333), (.034, .322), (.062, .285), (.073, .235), (.075, .185), (.075, .150)]
        yy = lambda z: s * (np.interp(z, [.15, .185, .225, .28, .333], [.0, .0, -.0, -.004, -.010]) + np.interp(z, [.15, .19, .23, .333], [hd(.15) + .0125, hd(.19) + .0125, hd(.23) + .0095, hd(.23) + .010]))
        P = np.array([(x, yy(z), z) for x, z in curve(up, 40)])
        add(ps, tube([tuple(p) for p in P], lambda t: .0072 if .16 < t < .84 else .0058, 8), "trim")
        for q in (-.075, .075):
            plate(ps, (q, s * (hd(.158) + .0105), .150), .020, .036, .005, "trim", r=.009, tilt=0)
            ball(ps, (q, s * (hd(.145) + .0135), .141), .0032, "metal", 8, 5)
    for sx in (-1, 1):
        for sy in (-1, 1):
            ball(ps, (sx * .125, sy * .045, .0005), .0045, "metal", 8, 5)
    wrap_up(ps, "handbag", 2500)


def bucketbag():
    ps = []
    H = .27
    n = 72
    prof = [(.100, .0, 0), (.112, .0015, 0), (.1175, .008, 0), (.119, .02, 0), (.120, .06, 0), (.119, .10, 0), (.117, .14, .05), (.112, .172, .25), (.101, .196, .6), (.084, .212, 1), (.074, .221, 1.1), (.075, .229, 1.1), (.084, .243, 1.1), (.093, .258, 1.1), (.097, .268, 1.1), (.0955, .270, 1.1)]
    b = np.linspace(0, 2 * PI, n, endpoint=False)
    R = []
    for r, z, k in prof:
        w = 1 + k * .055 * cos(b * 12) + k * .012 * cos(b * 5 + 1)
        R.append(np.c_[r * w * cos(b), r * w * sin(b) * .86, z + k * .003 * cos(b * 12 + .5)])
    R = np.array(R)
    v, f = loft(R, caps=False)
    f = orient(v, f, np.repeat([[0, 0, .12]], len(v), 0))
    half = n // 2
    f += [tuple(range(0, half + 1))[::-1], tuple([0] + list(range(half, n))[::-1])]
    ps.append(atlas_object("body", v, f, .12, H, mt("main")))
    I = R[7:] * np.array([.955, .955, 1]) + [0, 0, -.0005]
    vi, fi = loft(I, caps=False)
    fi = [q[::-1] for q in orient(vi, fi, np.repeat([[0, 0, .2]], len(vi), 0))] + [tuple(range(n))]
    ps.append(mesh_object("in", vi, fi, [(.5, .5)] * len(vi), mt("inner")))
    # bottom band and piping
    ringat = lambda r, z, ph=0: np.array([(r * math.cos(a), r * math.sin(a) * .862, z) for a in np.linspace(0, 2 * PI, 48, endpoint=False)])
    put(ps, loft(strip(ringat(.1205, .022), (0, 0, 1), .034, .004, closed=True), closed=True), "trim")
    # drawstring in the gathers, with two hanging ends
    bb = np.linspace(0, 2 * PI, 96, endpoint=False)
    cord = np.array([(.0765 * (1 + .055 * math.cos(a * 12)) * math.cos(a), .0765 * (1 + .055 * math.cos(a * 12)) * .862 * math.sin(a), .2225) for a in bb])
    cord[:, :2] *= 1.035
    rod(ps, cord, .0042, "trim", 7, True)
    y0 = -.0765 * .862 * 1.10
    for s in (-1, 1):
        P = curve([(s * .004, y0 - .001, .222), (s * .012, y0 - .013, .215), (s * .020, y0 - .032, .188), (s * .024, y0 - .042, .155), (s * .022, y0 - .044, .128)], 16)
        rod(ps, P, .0036, "trim", 7)
        e = P[-1]
        ball(ps, e, .0068, "metal", 9, 6)
        R2 = np.array([[(e[0] + r * math.cos(a), e[1] + r * math.sin(a), e[2] - .004 - h) for a in np.linspace(0, 2 * PI, 10, endpoint=False)] for r, h in ((.0045, 0), (.0068, .006), (.0078, .020), (.0088, .034))])
        put(ps, loft(R2), "trim")
    ball(ps, (0, y0 - .004, .222), .0095, "trim", 10, 6)
    for s in (-1, 1):
        put(ps, loft(strip(np.array([(s * .1215, 0, .115), (s * .1215, 0, .14), (s * .1175, 0, .165), (s * .116, 0, .185)]), (0, 1, 0), .026, .0045)), "trim")
        rod(ps, [(s * .1165, .016 * math.cos(a), .192 + .012 * math.sin(a)) for a in np.linspace(0, 2 * PI, 16, endpoint=False)], .0028, "metal", 6, True)
    P = curve([(-.117, 0, .198), (-.121, 0, .28), (-.108, 0, .39), (-.060, 0, .468), (0, 0, .492), (.060, 0, .468), (.108, 0, .39), (.121, 0, .28), (.117, 0, .198)], 42)
    N = unit(np.cross(tangents(P), (0, 1, 0)))
    tw = np.interp(np.linspace(0, 1, 42), [0, .2, .8, 1], [0, .8, .8, 0])[:, None]
    put(ps, loft(strip(P, np.array([[0, 1, 0]]) * (1 - tw * .3) + N * tw, .024, .0046, crown=.0006)), "trim")
    wrap_up(ps, "bucketbag", 2500)


# ---------- hats ----------
def beret():
    ps = []
    n = 64
    b = np.linspace(0, 2 * PI, n, endpoint=False)
    # meridian from the band out to the edge and over the top; the disc sits off to one side
    prof = [(.078, .002, 0), (.0795, .012, 0), (.082, .018, .1), (.100, .023, .5), (.120, .030, .85), (.1315, .040, 1), (.1345, .050, 1), (.130, .060, 1), (.115, .069, 1), (.090, .0755, 1), (.060, .079, 1), (.030, .080, 1), (.010, .0805, 1), (.0, .0805, 1)]
    prof = curve([(a, c, d * .001) for a, c, d in prof], 30)
    R = []
    for r, z, k in prof:
        k = min(1, max(0, k * 1000))
        r = max(0, r)
        w = 1 + k * .010 * cos(2 * b + .6) * min(1, r / .1)
        x, y = r * w * cos(b), r * w * sin(b)
        sl = x / .135
        zz = z - k * (.0165 * sl + .006 * sl * sl) + k * .011 * sin(b) * min(1, r / .135)
        R.append(np.c_[x + (1 - k) * -.018, y * 1.0 + (1 - k) * .004, zz])
    R = np.array(R)
    xm, xM = R[:, :, 0].min(), R[:, :, 0].max()
    R[:, :, 0] = (R[:, :, 0] - (xm + xM) / 2) * .27 / (xM - xm)
    R[:, :, 2] -= R[:, :, 2].min()
    R[:, :, 2] *= .0895 / R[:, :, 2].max()
    v, f = loft(R, caps=False)
    f = orient(v, f, np.repeat([[0, 0, .045]], len(v), 0))
    planar = lambda i, b: ((1 - v[i, 0] / .135) / 2 if b else (1 + v[i, 0] / .135) / 2, v[i, 2] / .09)
    rim = 1 + int(np.argmax(R[:, 0, 0]))
    split_uv(ps, (v, f), [int(q[0] // n < rim and v[list(q), 1].mean() > 0) for q in f], planar, ref=np.repeat([[0, 0, .045]], len(v), 0))
    c = R[0].mean(0)
    I = np.array([c + (q - c) * [.955, .955, 1] + [0, 0, .0006] for q in R[:6]])
    vi, fi = loft(I, caps=False)
    fi = [q[::-1] for q in orient(vi, fi, np.repeat([[c[0], c[1], .02]], len(vi), 0))] + [tuple(range(5 * n, 6 * n))]
    ps.append(mesh_object("in", vi, fi, [(.5, .5)] * len(vi), mt("inner")))
    rod(ps, R[0] + [0, 0, .0045], .0044, "trim", 7, True)
    t = R[-1].mean(0)
    rod(ps, curve([t + [0, 0, -.004], t + [.001, 0, .006], t + [.004, -.001, .014]], 6), lambda q: .0036 - .0008 * q, "main", 7)
    ps[-1].data.uv_layers[0].data.foreach_set("uv", np.repeat([[.25, .97]], len(ps[-1].data.loops), 0).ravel())
    wrap_up(ps, "beret", 1500)


def cowboyhat():
    ps = []
    n = 72
    H = .17
    b = np.linspace(0, 2 * PI, n, endpoint=False)
    cb, sb = cos(b), sin(b)
    Rx, Ry = .080, .098
    base = .034

    def brim(q, under=0.0):
        """q 0 at the crown, 1 at the edge."""
        ex = (.112 * np.abs(cb) ** 1.6 + .076 * np.abs(sb) ** 1.6) * q
        x, y = (Rx * 1.03 + ex) * cb, (Ry * 1.03 + ex) * sb
        up = np.abs(cb) ** 2.2 * (np.sin(q * PI / 2 * 1.0) ** 1.0 * .012 + .052 * q**2.3)
        dn = np.abs(sb) ** 3 * (.031 * q**1.35)
        x = x * (1 - .06 * q**3 * np.abs(cb) ** 2)
        return np.c_[x, y, base + up - dn - under]

    def crown(a):
        """a 0 at the base, 1 at the top centre."""
        t = a * PI / 2
        p = 4.2
        r, h = abs(math.cos(t)) ** (2 / p), math.sin(t) ** (2 / p)
        x, y = Rx * r * (1 - .10 * h) * cb, Ry * r * (1 - .09 * h) * sb
        z = np.full(n, h)
        fr = np.clip(-y / Ry, 0, 1)
        # dents on both sides of the front, crease along the top
        x = x * (1 - .34 * fr**1.2 * h**4)
        top = np.clip((h - .80) / .20, 0, 1)
        crease = np.exp(-(x / .021) ** 2) * (1 - .45 * np.clip(np.abs(y) / Ry, 0, 1) ** 2)
        dent = np.exp(-((np.abs(x) - .050) / .020) ** 2 - ((y + .040) / .036) ** 2)
        z = z * (H - base) - top * (.034 * crease + .016 * dent) + top * .004 * (y / Ry) ** 2 * 1.5
        return np.c_[x, y, base + z]

    cr = [crown(a) for a in np.r_[np.linspace(0, .30, 7), np.linspace(.36, 1, 14)]]
    rows = [brim(q) for q in np.linspace(1, 0, 9)] + cr
    E = brim(1.0)
    edge = [brim(.985, .0045), brim(1.0, .0036) + np.c_[cb * .0012, sb * .0012, 0 * cb], E + np.c_[cb * .0014, sb * .0014, np.full(n, -.0012)]]
    under = [brim(q, .0046) for q in np.linspace(0, .9, 7)]
    R = np.array(under + edge + rows)
    zmax = R[:, :, 2].max()
    R[:, :, 2] = np.where(R[:, :, 2] > base, base + (R[:, :, 2] - base) * (H - base) / (zmax - base), R[:, :, 2])
    R[:, :, 2] -= min(0, R[:, :, 2].min())
    R[:, :, 0] *= .19 / np.abs(R[:, :, 0]).max()
    v, f = loft(R, caps=False)
    ref = np.zeros((len(R), n, 3))
    f = orient(v, f, np.repeat([[0, 0, .03]], len(v), 0))
    # the outside is up on the brim and out on the crown
    k = 12 * n
    q = np.array(v)[list(f[12 * n + 5])]
    if np.cross(q[1] - q[0], q[2] - q[0])[2] < 0:
        f = [g[::-1] for g in f]
    s0 = len(under) + len(edge) + 9
    planar = lambda i, b: ((1 - v[i, 0] / .19) / 2 if b else (1 + v[i, 0] / .19) / 2, v[i, 2] / H)
    ob = split_uv([], (v, f), [int(min(q) // n >= s0 + 1 and v[list(q), 1].mean() > 0) for q in f], planar, ref="keep")
    ps.append(ob)
    I = R[s0:s0 + 9] * np.array([.95, .95, 1]) - [0, 0, .004]
    I[:, :, 2] = np.minimum(I[:, :, 2], .108)
    vi, fi = loft(I, caps=False)
    fi = [g[::-1] for g in orient(vi, fi, np.repeat([[0, 0, base + .03]], len(vi), 0))] + [tuple(range(8 * n, 9 * n))]
    ps.append(mesh_object("in", vi, fi, [(.5, .5)] * len(vi), mt("inner")))
    # hat band
    band = R[s0 + 2]
    band = np.array([np.array([np.interp(base + .0145, R[s0:s0 + 8, j, 2], R[s0:s0 + 8, j, i]) for i in range(3)]) for j in range(n)])
    out = unit(np.c_[band[:, 0] / Rx**2, band[:, 1] / Ry**2, 0 * b])
    put(ps, loft(strip(band + out * .0014, (0, 0, 1), .021, .0042, closed=True), closed=True), "trim")
    j = int(n * .69)
    c = band[j] + out[j] * .006
    ex = np.array([-out[j][1], out[j][0], 0])
    rod(ps, [c + ex * x + np.array([0, 0, 1]) * z for x, z in rrect(.022, .026, .005, 3)], .0024, "metal", 6, True)
    rod(ps, [c + ex * .011 * 0 + [0, 0, -.0005] - ex * .011, c + out[j] * .0015, c + ex * .011], .0018, "metal", 6)
    wrap_up(ps, "cowboyhat", 2500)


def curls(R, size, amp, rng, wrap=True, closed=False):
    """Cover a stack of rings with rounded bumps, like sheepskin."""
    n, m = R.shape[:2]
    P = R.reshape(-1, 3)
    v, f = loft(R, wrap=wrap, closed=closed, caps=False)
    c = R.mean(1, keepdims=True).repeat(m, 1).reshape(-1, 3)
    N = unit(P - c)
    order = rng.permutation(len(P))
    seeds = []
    for i in order:
        if all(np.linalg.norm(P[i] - q) > size * .82 for q in seeds):
            seeds.append(P[i])
    S = np.array(seeds)
    d = np.linalg.norm(P[:, None] - S[None], axis=2)
    k = size * rng.uniform(.85, 1.15, len(S))
    h = np.sqrt(np.clip(1 - (d / k) ** 2, 0, 1)).max(1)
    return (P + N * (h[:, None] - .5) * amp).reshape(n, m, 3)


def trapper():
    ps = []
    rng = np.random.default_rng(4)
    H = .20
    n = 64
    b = np.linspace(0, 2 * PI, n, endpoint=False)
    cb, sb = cos(b), sin(b)
    Rx, Ry = .088, .096
    side = np.abs(cb)
    # how far down the hat reaches all the way round: ear flaps at the sides, short at front and back
    ear = np.clip((np.abs(cb) - .34) / .42, 0, 1)
    ear = ear * ear * (3 - 2 * ear) * np.where(sb < 0, 1, .92)
    low = np.where(sb < 0, .088, .058) * (1 - ear) + .012 * ear
    R = []
    for a in np.linspace(0, 1, 8):
        z = low + (.098 - low) * a
        fl = 1 + .20 * ear * (1 - a) ** 1.3
        R.append(np.c_[Rx * cb * fl, Ry * sb * (1 - .10 * ear * (1 - a)), z])
    for a in np.linspace(0, PI / 2, 15)[1:]:
        r, h = math.cos(a) ** (2 / 2.3), math.sin(a) ** (2 / 2.3)
        R.append(np.c_[Rx * r * cb, Ry * r * sb, .098 + (H - .098) * h * np.ones(n)])
    R = np.array(R)
    v, f = loft(R, caps=False)
    f = orient(v, f, np.repeat([[0, 0, .08]], len(v), 0))
    ps.append(atlas_object("t", v, f, .12, H, mt("main")))
    I = R[:14] * np.array([.90, .90, 1])
    I = np.where(np.arange(14)[:, None, None] == 0, R[:1] * np.array([.96, .96, 1]), I)
    k = 1 + .05 * rng.uniform(-1, 1, I.shape[:2])
    I[1:, :, 0] *= k[1:]
    I[1:, :, 1] *= k[1:]
    vi, fi = loft(I, caps=False)
    fi = [q[::-1] for q in orient(vi, fi, np.repeat([[0, 0, .08]], len(vi), 0))]
    ps.append(mesh_object("in", vi, fi, [(.5, .5)] * len(vi), mt("inner")))
    # fur along the whole lower edge, thick on the ear flaps, and a turned-up panel over the forehead
    prof = np.array([(.002, .086), (.012, .078), (.023, .084), (.0275, .097), (.028, .110), (.026, .124), (.020, .136), (.009, .141), (.001, .134), (-.004, .110)])
    fine, rough = [], []
    for out, ne, me, na, mp in ((fine, 300, 14, 66, 30), (rough, 110, 8, 27, 10)):
        e = even(np.r_[R[0], R[0][:1]], ne + 1)[:-1]
        ex = np.clip((np.abs(e[:, 0]) - .05) / .04, 0, 1)
        for _ in range(ne // 12):
            e = (np.roll(e, 1, 0) + e * 2 + np.roll(e, -1, 0)) / 4
        T = tangents(e, True)
        o_ = unit(np.c_[e[:, :2], 0 * ex])
        o_ = unit(o_ - T * (o_ * T).sum(1, keepdims=True))
        u_ = np.cross(T, o_)
        q = np.linspace(0, 2 * PI, me, endpoint=False)
        r_ = (.0105 + .0050 * ex)[:, None, None]
        roll = (e * [.985, .985, 1] + [0, 0, .003])[:, None] + (o_[:, None] * cos(q)[None, :, None] + u_[:, None] * sin(q)[None, :, None]) * r_
        pr = curve(prof, mp, True)
        rows = []
        for t in np.linspace(-1, 1, na):
            a = -PI / 2 + t * 1.02
            ed = max(.02, 1 - abs(t) ** 7) ** .5
            rows.append([((Rx + d * ed) * math.cos(a), (Ry + d * ed) * math.sin(a), .109 + (z - .109) * (.35 + .65 * ed)) for d, z in pr])
        rows = np.array(rows)
        k = (.0135, .0125) if out is fine else (.022, .0085)
        put(out, loft(curls(roll, *k, rng, closed=True), closed=True), "inner")
        put(out, loft(curls(rows, *k, rng)), "inner")
    ball(ps, (0, 0, H - .0005), .009, "trim", 12, 6, squash=.55)
    wrap_up(ps, "trapper", 2400, fine, rough)


# ---------- accessories ----------
def belt():
    """Rolled up loosely, buckle to the front. The picture is the strap: the front half of the outer turn is
    'front', everything else is 'back', both at true length."""
    ps = []
    W = .040
    turns = 3.0
    N = 150
    # a flattened spiral that starts at the buckle in the middle of the front and winds inwards
    th = np.linspace(0, 2 * PI * turns, N * 3)
    k = 1 - .20 * th / th[-1]
    sq = lambda v, e: np.sign(v) * np.abs(v) ** e
    P = np.c_[.128 * k * sq(np.sin(th), .85) - .0 * th, -.066 * k * sq(np.cos(th), .85) - .004 * (1 - k), np.full(len(th), W / 2 + .003)]
    P = even(P, N)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    R = strip(P, (0, 0, 1), W, .0046, nu=5, fat=8)
    v, f = loft(R)
    m = R.shape[1]
    turn = np.interp(s, s[np.r_[0:N]], th[np.round(np.linspace(0, len(th) - 1, N)).astype(int)])
    ang = np.arctan2(P[:, 0], -P[:, 1])
    pos = np.array([ang[i] * .30 / PI for i in range(N)])  # metres along the strap from the front centre
    cen = np.repeat(P * [.2, .2, 1], m, 0)
    back, inn = [], []
    outer = R[4, 2, 1] < P[4, 1]  # are the first points of each ring on the outside?
    for q in f:
        i = [x // m for x in q]
        a = np.mean([ang[x] if abs(ang[x]) < 3 or len(set(i)) < 3 else ang[x] for x in i])
        w = np.array([ang[x] for x in i])
        if w.max() - w.min() > PI:
            a = PI
        back.append(1 if abs(a) > PI / 2 or max(i) > N // 3 + 6 else 0)
        j = sorted({x % m for x in q})
        inn.append((j[0] >= 4 or j == [0, m - 1]) == outer)

    def uvf(i, b):
        a = ang[i // m]
        if b:
            a = a - PI if a > 0 else a + PI
            a = max(-PI / 2, min(PI / 2, a))
        return (a / PI + .5, (v[i, 2] - .003) / W)

    split_uv(ps, (v, f), back, uvf, inner=inn)
    # tail of the strap laid over the front and through the buckle, with holes
    y = P[0, 1]
    tail = np.array([(x, y - .0058 - .0012 * math.sin((x + .02) / .10 * PI) + .9 * max(0, x - .03) ** 2, W / 2 + .003) for x in np.linspace(-.012, .088, 14)])
    Rt = strip(tail, (0, 0, 1), W * .96, .0044, fat=8)
    tip = tail[-1]
    vt, ft = loft(Rt)
    k = Rt.shape[1]
    pt = [i for i in range(13 * k, 14 * k)]
    vt = np.array(vt)
    for i in pt:
        d = abs(vt[i, 2] - tip[2]) / (W / 2)
        vt[i, 0] += .014 * (1 - d**2)
    put(ps, (vt, ft), "main", lambda v: np.c_[np.clip(v[:, 0] / .30 + .5, 0, 1) * .5, np.clip((v[:, 2] - .003) / W, 0, 1)])
    for x in (.030, .048, .066):
        yy = np.interp(x, tail[:, 0], tail[:, 1])
        ball(ps, (x, yy - .0010, W / 2 + .003), .0026, "inner", 8, 5)
    # keeper loop and buckle
    x = .024
    yy = np.interp(x, tail[:, 0], tail[:, 1])
    rr = [(x, yy - .0045, .0015), (x, yy - .0045, W + .0045), (x, yy + .009, W + .0045), (x, yy + .009, .0015)]
    put(ps, loft(strip(even(np.array(rr), 20, True), (1, 0, 0), .010, .0028, closed=True), closed=True), "trim")
    c = (-.012, y - .0100, W / 2 + .003)
    P2 = [(c[0] + a, c[1] - .0015 * math.cos(a / .024 * PI / 2), c[2] + b_) for a, b_ in even(rrect(.050, W + .013, .011, 5), 30, True)]
    rod(ps, P2, .0043, "metal", 8, True)
    rod(ps, [(c[0] - .024, c[1] - .001, c[2]), (c[0] - .010, c[1] - .004, c[2]), (c[0] + .010, c[1] - .005, c[2]), (c[0] + .026, c[1] - .003, c[2])], .0030, "metal", 7)
    zmin = min(q.co.z for o in ps for q in o.data.vertices)
    for o in ps:
        o.data.transform(Matrix.Translation((0, 0, -zmin)))
    wrap_up(ps, "belt", 1800)


def scarf():
    """Hung over a small stand, both fringed ends down."""
    z0, z1, bar, t = .048, .348, .336, .0050
    ps, fine, rough = [], [], []

    def cloth(out, nx, nd):
        u = np.linspace(-1, 1, nx)

        def row(d, side):
            """d metres below the fold; side -1 front, 1 back."""
            k = min(1, d / .30)
            w = .078 + .032 * (1 - (1 - k) ** 2.4)
            g = np.exp(-d / .16)
            folds = .0085 * g * cos(u * 9.4 + .4 * side) + .0075 * cos(u * 6.6 + 1.0 + side) * (1 - .8 * g) + .002 * sin(u * 13 + k * 2)
            y = side * (.0125 + .009 * k) + folds * (1 if side < 0 else -.8) + side * .002
            return np.c_[u * w + .004 * k * side, y, np.full(nx, z1 - d) + .0015 * cos(u * 6) * (1 - k)]

        over = lambda a: np.c_[u * .078, np.full(nx, -.0125 * math.cos(a)) + .0085 * cos(u * 9.4) * -math.cos(a) * .9, z1 - .012 + .012 * math.sin(a) + 0 * u]
        ds = np.r_[np.linspace(.30, .02, nd), .012]
        G = np.array([row(d, -1) for d in ds] + [over(a) for a in (.7, PI / 2, PI - .7)] + [row(d, 1) for d in ds[::-1]])
        h, o = len(G), len(G) * nx
        N = unit(np.cross(np.gradient(G, axis=1), np.gradient(G, axis=0)))
        if N[2, :, 1].mean() > 0:
            N = -N
        A = G + N * t * np.sqrt(np.clip(1 - np.abs(u) ** 24, 0, 1))[None, :, None]
        V = np.vstack([A.reshape(-1, 3), G.reshape(-1, 3)])
        F = grid_faces(h, nx) + grid_faces(h, nx, flip=True, off=o)
        F += [(i * nx, (i + 1) * nx, (i + 1) * nx + o, i * nx + o) for i in range(h - 1)] + [(i * nx + nx - 1 + o, (i + 1) * nx + nx - 1 + o, (i + 1) * nx + nx - 1, i * nx + nx - 1) for i in range(h - 1)]
        F += [(j + 1, j, j + o, j + 1 + o) for j in range(nx - 1)] + [((h - 1) * nx + j, (h - 1) * nx + j + 1, (h - 1) * nx + j + 1 + o, (h - 1) * nx + j + o) for j in range(nx - 1)]
        back = [1 if np.mean([(i % o) // nx for i in q]) > h // 2 else 0 for q in F]
        split_uv(out, (V, F), back, lambda i, b: ((1 - (i % nx) / (nx - 1)) if b else (i % nx) / (nx - 1), (V[i, 2] - z0) / (z1 - z0)))
        return G, N

    cloth(rough, 21, 7)
    rough[0]["keep"] = 99.0
    G, N = cloth(fine, 37, 18)
    nx = G.shape[1]
    rng = np.random.default_rng(2)
    for k in (0, len(G) - 1):
        for i in range(20):
            q = (i + .5) / 20 * (nx - 1)
            j = int(q)
            p = G[k, j] * (1 - q + j) + G[k, j + 1] * (q - j) + N[k, j] * t / 2
            dx, dy, ln = rng.uniform(-.002, .002), rng.uniform(-.002, .002), rng.uniform(.033, .038)
            add(ps, tube([(p[0], p[1], p[2] + .003), (p[0], p[1], p[2] - .005), (p[0] + dx * .3, p[1] + dy * .3, p[2] - .010), (p[0] + dx, p[1] + dy, p[2] - ln)], lambda s: (.0036, .0042, .0026, .0044)[round(s * 3)], 5), "trim")
    # stand
    plate(ps, (0, 0, .005), .19, .12, .010, "inner", r=.02, bev=.003, tilt=PI / 2, n=6)
    rod(ps, [(0, .002, .008), (0, .002, .17), (0, .002, bar - .006)], .0062, "inner", 10)
    rod(ps, [(x, 0, bar - .007) for x in (-.108, -.05, 0, .05, .108)], .0068, "inner", 10)
    for s in (-1, 1):
        ball(ps, (s * .110, 0, bar - .007), .0098, "inner", 12, 7)
    wrap_up(ps, "scarf", 2500, fine, rough)


def shades():
    """Front half of the picture is the front of the frame, back half is one arm (hinge at x -7.5, tip at 7.5)."""
    ps = []
    H = .055
    wrap = lambda x: .010 * (np.abs(x) / .075) ** 2.2
    n = 44
    for s in (-1, 1):
        In = curve([(.0125, .036), (.018, .0425), (.036, .0445), (.056, .0435), (.0645, .036), (.062, .021), (.051, .0095), (.035, .0065), (.020, .0115), (.0135, .023)], n, True)
        Ot = curve([(.0060, .042), (.014, .0495), (.036, .0525), (.060, .0545), (.0735, .0535), (.0745, .043), (.0705, .022), (.057, .0035), (.035, .0004), (.0145, .0050), (.0072, .021)], n, True)
        # line the two outlines up by angle
        c = np.array([.038, .026])
        lo = np.unwrap(np.arctan2(*(Ot - c).T[::-1]))
        li = np.unwrap(np.arctan2(*(In - c).T[::-1]))
        ts = np.linspace(0, 2 * PI, n, endpoint=False)
        at = lambda P, a: np.stack([np.interp(ts, np.sort(np.mod(a, 2 * PI)), P[np.argsort(np.mod(a, 2 * PI)), k], period=2 * PI) for k in (0, 1)], 1)
        A, B = at(In, li), at(Ot, lo)
        to3 = lambda P: np.c_[s * P[:, 0], wrap(P[:, 0]), P[:, 1]]
        R = ribbon(to3(A), to3(B), .0072, closed=True, nu=7, fat=4)
        uv = lambda v: np.c_[np.clip(v[:, 0] / .15 + .5, .004, .996) * .5, np.clip(v[:, 2] / H, 0, 1)]
        put(ps, loft(R, closed=True), "main", uv)
        # lens, gently domed
        L = [np.c_[s * (c[0] + (A[:, 0] - c[0]) * k), wrap(c[0] + (A[:, 0] - c[0]) * k) - .0030 * (1 - k * k) + dy, c[1] + (A[:, 1] - c[1]) * k] for k, dy in ((.02, .0), (.5, .0), (1.04, .0), (1.04, .0016), (.5, .0016), (.02, .0016))]
        put(ps, loft(np.array(L)), "inner")
        # arm
        P = curve([(s * .0715, .012, .0465), (s * .0722, .035, .0465), (s * .0715, .075, .046), (s * .070, .100, .042), (s * .0685, .122, .029), (s * .068, .140, .010)], 24)
        w = lambda q: .0125 - .0050 * min(1, q / .5) + .003 * max(0, (q - .7) / .3)
        Rt = strip(P, (0, .12, 1), w, .0050, nu=5, fat=4)
        put(ps, loft(Rt), "main", lambda v: np.c_[.5 + .5 * np.clip(v[:, 1] / .148, .01, .99), np.clip(.5 + (v[:, 2] - np.interp(v[:, 1], P[:, 1], P[:, 2])) / .016, 0, 1)])
        plate(ps, (s * .0690, .0075, .0465), .006, .010, .009, "metal", r=.002, bev=.001, n=3)
        for dz in (.0445, .0490):
            ball(ps, (s * .0672, wrap(.0672) - .0036, dz), .0014, "metal", 8, 5)
        rod(ps, [(s * .0095, .003, .026), (s * .0085, .009, .024), (s * .0105, .0125, .019)], lambda q: .0018 + .0016 * q, "metal", 6)
    # bridge
    P = curve([(-.0125, .0, .0405), (-.006, -.0008, .0425), (0, -.001, .0432), (.006, -.0008, .0425), (.0125, 0, .0405)], 13)
    put(ps, loft(strip(P, (0, 0, 1), .0105, .0072, nu=7, fat=4)), "main", lambda v: np.c_[np.clip(v[:, 0] / .15 + .5, .004, .996) * .5, np.clip(v[:, 2] / H, 0, 1)])
    wrap_up(ps, "shades", 2000)


def chain():
    """Chunky chain with a round medallion on a necklace bust."""
    ps = []
    prof = [(.088, .040, 0), (.094, .046, .003), (.0965, .049, .012), (.0965, .051, .035), (.091, .052, .060), (.079, .050, .085), (.063, .045, .108), (.047, .040, .128), (.0385, .036, .148), (.0355, .034, .168), (.0355, .034, .188), (.0370, .0355, .203), (.0365, .035, .209), (.032, .031, .2125)]
    P = curve([(a, b, c) for a, b, c in prof], 26)
    n = 40
    b = np.linspace(0, 2 * PI, n, endpoint=False)
    sq = lambda v: np.sign(v) * np.abs(v) ** .86
    lean = lambda z: .012 * (z / .2)
    R = np.array([np.c_[w * sq(cos(b)), d * sq(sin(b)) + lean(z), np.full(n, z)] for w, d, z in P])
    put(ps, loft(R), "inner")["keep"] = .35
    wz = lambda z: np.interp(z, P[:, 2], P[:, 0])
    dz = lambda z: np.interp(z, P[:, 2], P[:, 1])
    a = np.linspace(-PI, PI, 400)
    z = .078 + .096 * ((1 - cos(a)) / 2) ** .62
    path = np.c_[wz(z) * sin(a), -dz(z) * cos(a) + lean(z), z]
    out = unit(np.c_[sin(a) / wz(z), -cos(a) / dz(z), .25 / dz(z) * 0 + 3.0 * (z < .13)])
    path = path + out * .0042
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
    L = s[-1]
    k = 50
    pick = lambda q: np.array([np.interp(q, s, path[:, i]) for i in range(3)])
    gap = .034
    for i in range(k):
        q = L / 2 + gap / 2 + (L - gap) * (i + .5) / k
        q = q % L
        ln = (L - gap) / k
        c, d = pick(q), unit(pick((q + .003) % L) - pick((q - .003) % L))
        nrm = unit(np.array([np.interp(q, s, out[:, x]) for x in range(3)]))
        up = unit(np.cross(d, nrm))
        t = (.62 if i % 2 else -.62)
        A = up * math.cos(t) + nrm * math.sin(t)
        loop = [tuple(c + d * math.cos(x) * ln * .74 + A * math.sin(x) * .0046) for x in np.linspace(0, 2 * PI, 10, endpoint=False)]
        add(ps, tube(loop, .0018, 5, closed=True), "metal")
    # beads either side of the pendant
    for sg in (-1, 1):
        for i in range(2):
            c = pick(L / 2 + sg * (.0075 + i * .0088))
            ball(ps, c + [0, -.0015, 0], .0048, "trim", 10, 7)
    # medallion
    zc = .0475
    yc = -dz(.05) + lean(.05) - .0085
    r = .0235
    rod(ps, [(.0052 * math.cos(x) * .8, -dz(.072) + lean(.072) - .0065 + .003 * math.sin(x), .0755 + .0055 * math.sin(x)) for x in np.linspace(0, 2 * PI, 12, endpoint=False)], .0019, "metal", 6, True)
    tl = .10
    o = np.array([(r * math.cos(x), r * math.sin(x)) for x in np.linspace(0, 2 * PI, 32, endpoint=False)])
    plate(ps, (0, yc + .001, zc), 0, 0, .006, "metal", outline=o, tilt=tl, bev=.0015)
    rod(ps, [(x, yc - .0025 + z_ * math.sin(tl), zc + z_ * math.cos(tl)) for x, z_ in o * .96], .0024, "metal", 7, True)
    ps[-1]["keep"] = 2.0
    f = o * .89
    D = [np.c_[f[:, 0] * q, np.full(32, yc - .0032 - .0010 * (1 - q * q)) + f[:, 1] * q * math.sin(tl), zc + f[:, 1] * q * math.cos(tl)] for q in (1, .66, .33, .02)]
    put(ps, loft(np.array(D)), "main", lambda v: np.c_[(v[:, 0] / .2 + .5) * .5, np.clip(v[:, 2] / .22, 0, 1)], ref=(0, 0, zc))
    ps[-1]["keep"] = 4.0
    wrap_up(ps, "chain", 2500)


def kneeboot():
    """Tall pull-on boot: a slim shaft to just under the knee, round toe, low block heel."""
    ps = []
    B = [(-.134, .385), (-.136, .33), (-.135, .27), (-.129, .21), (-.121, .15), (-.119, .11), (-.126, .075), (-.128, .050), (-.110, .037), (-.055, .030), (.000, .018), (.045, .011), (.085, .009), (.118, .011), (.138, .015), (.1465, .019)]
    F = [(-.018, .385), (-.017, .33), (-.020, .27), (-.030, .21), (-.037, .165), (-.030, .136), (-.008, .114), (.012, .100), (.032, .088), (.052, .077), (.072, .067), (.092, .059), (.112, .050), (.131, .040), (.143, .030), (.1475, .022)]
    w = [.054, .056, .054, .047, .039, .036, .036, .036, .036, .036, .040, .045, .045, .038, .024, .006]
    egg = [0, 0, 0, 0, 0, .02, .06, .12, .16, .20, .22, .24, .22, .16, .1, 0]
    R, K = sock(ps, B, F, w, egg, 46, top=lambda k, y: 0 * np.abs(y), UL=.335, UZ=.40, x0=-.168, lining=.42)
    rod(ps, R[0], .0030, "trim", 7, True)
    ps[-1]["keep"] = 1.8
    # strap and buckle round the ankle
    q = R[int(np.argmin([abs(r[:, 2].mean() - .125) for r in R]))]
    c = q.mean(0)
    put(ps, loft(ribbon(c + (q - c) * 1.035 - (0, 0, .006), c + (q - c) * 1.035 + (0, 0, .006), .0026, closed=True, nu=5, out=c), closed=True), "trim")
    j = int(np.argmin(q[:, 1]))
    plate(ps, c + (q[j] - c) * 1.06, .016, .017, .004, "metal", r=.003)
    L = .276
    T, X, W, C = plan(38, L, [0, .14, .32, .5, .66, .80, .9, 1], [.035, .037, .034, .039, .0465, .043, .034, .020], heel=(.12, 2.2, .5), toe=(.80, 2.2, .5), bend=0)
    X = X + .0095
    O = around(T, X, W, C)
    zb = lambda t: float(interp(np.array([t]), [0, .24, .36, .5, .65, .8, 1], [.032, .031, .024, .011, .006, .005, .009])[0])
    slab(ps, O, [(-.002, zb, ""), (.002, lambda t: zb(t) + .001, "outsole"), (.0028, lambda t: zb(t) + .0055, "outsole"), (.0028, lambda t: zb(t) + .0056, "sole"), (.002, lambda t: zb(t) + .009, "sole"), (-.004, lambda t: zb(t) + .0098, "sole")], over="sole", q=5)
    side = [(X[i], W[i]) for i in range(len(T)) if T[i] < .27]
    xe = side[-1][0] + .004
    g = np.array([(x, y) for x, y in side] + [(xe, y) for y in np.linspace(side[-1][1], -side[-1][1], 7)[1:-1]] + [(x, -y) for x, y in side[::-1][:-1]])
    cen = np.array([g[:, 0].mean(), 0])
    put(ps, loft(np.array([np.c_[cen + (g - cen) * (1.03 - .05 * k), np.full(len(g), .0325 * (1 - k)) if k else [zb((x - .0095) / L + .5) + .001 for x in g[:, 0]]] for k in np.linspace(0, 1, 6)])), "outsole")
    pair(ps, "kneeboot", 2500, gap=.066, turn=.05)


def watch():
    """A wristwatch on its little display cushion. The picture is the dial."""
    ps = []
    a = np.linspace(0, 2 * PI, 48, endpoint=False)
    ring = np.c_[np.zeros(48), .036 * cos(a), .036 + .032 * sin(a)]
    put(ps, loft(ribbon(ring - (.011, 0, 0), ring + (.011, 0, 0), .0034, closed=True, nu=7, crown=.0004, out=(0, 0, .036)), closed=True), "trim")
    # cushion
    C = [np.c_[np.full(24, x), r * cos(np.linspace(0, 2 * PI, 24, endpoint=False)) * 1.1, .034 + r * sin(np.linspace(0, 2 * PI, 24, endpoint=False)) * .98] for x, r in ((-.048, .004), (-.047, .018), (-.040, .0285), (-.020, .0310), (0, .0312), (.020, .0310), (.040, .0285), (.047, .018), (.048, .004))]
    put(ps, loft(np.array(C)), "inner")
    f = PI - .62
    n, up = np.array([0, math.cos(f), math.sin(f)]), np.array([0, math.sin(f), -math.cos(f)])
    o = np.array([0, .036 * math.cos(f), .036 + .032 * math.sin(f)])
    at = lambda px, py, d: o + np.array([px, 0, 0]) + up * py + n * d
    b = np.linspace(0, 2 * PI, 40, endpoint=False)
    disc = lambda r, d: np.array([at(r * math.cos(q), r * math.sin(q), d) for q in b])
    put(ps, loft(np.array([disc(r, d) for r, d in ((.0150, -.003), (.0200, -.002), (.0212, .001), (.0212, .0055), (.0200, .0070))])), "metal")
    put(ps, loft(np.array([disc(r, d) for r, d in ((.0205, .0066), (.0200, .0086), (.0178, .0092), (.0168, .0078))]), caps=False), "sole")
    V = [at(0, 0, .0080)] + [q for r in (.0085, .0172) for q in disc(r, .0079)]
    F = [(0, 1 + k, 1 + (k + 1) % 40) for k in range(40)] + [(1 + k, 41 + k, 41 + (k + 1) % 40, 1 + (k + 1) % 40) for k in range(40)]
    flat = [(0., 0.)] + [(r * math.cos(q), r * math.sin(q)) for r in (.0085, .0172) for q in b]
    put(ps, (np.array(V), F), "main", np.array([((x / .036 + .5) * .5, y / .036 + .5) for x, y in flat]), ref=tuple(o - n * .2))
    # lugs and crown
    for sx in (-1, 1):
        for sy in (-1, 1):
            rod(ps, [at(sx * .0105, sy * .0165, .003), at(sx * .0105, sy * .0235, -.001)], .0026, "metal", 7)
    rod(ps, [at(.0205, 0, .0032), at(.0250, 0, .0032)], .0027, "metal", 10)
    wrap_up(ps, "watch", 1500)


ALL = [kneeboot, watch, slide, clog, pump, cowboyboot, tabi, saddle, messenger, beltbag, handbag, bucketbag, beret, cowboyhat, trapper, belt, scarf, shades, chain]

if __name__ == "__main__":
    cli(ALL, __file__)
