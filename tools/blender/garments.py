"""Builds every garment as sewn front/back pattern pieces, drapes them with a small
position-based cloth solver, adds collars / pockets / hardware, bakes AO, exports GLB.

  python tools/blender/garments.py [name ...]
"""
import json
import math
import os
import sys

import bpy  # noqa: F401  (must come before mathutils)
import numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../public/models")
META = {}
STEP = 0.0175


# ---------- 2D pattern helpers ----------
def resample(pts, step):
    pts = np.asarray(pts, float)
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]
    n = max(1, int(round(d[-1] / step)))
    t = np.linspace(0, d[-1], n + 1)
    return np.c_[np.interp(t, d, pts[:, 0]), np.interp(t, d, pts[:, 1])]


def curve(*p, n=14):
    """Smooth Catmull-Rom through the points."""
    p = [np.array(q, float) for q in p]
    p = [2 * p[0] - p[1]] + p + [2 * p[-1] - p[-2]]
    out = []
    for i in range(1, len(p) - 2):
        a, b, c, d = p[i - 1:i + 3]
        for k in range(n):
            t = k / n
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3))
    out.append(p[-2])
    return [tuple(q) for q in out]


def inside(poly, P):
    x, y = P[:, 0], P[:, 1]
    r = np.zeros(len(P), bool)
    n = len(poly)
    for i in range(n):
        x0, y0 = poly[i]
        x1, y1 = poly[(i + 1) % n]
        c = ((y0 > y) != (y1 > y)) & (x < (x1 - x0) * (y - y0) / ((y1 - y0) or 1e-12) + x0)
        r ^= c
    return r


def seg_dist(P, A, B):
    d = B - A
    t = np.clip(((P - A) @ d) / max(d @ d, 1e-12), 0, 1)
    return np.hypot(*(P - A - t[:, None] * d).T)


def poly_dist(P, poly):
    poly = np.asarray(poly)
    m = np.full(len(P), 9.0)
    for i in range(len(poly)):
        m = np.minimum(m, seg_dist(P, poly[i], poly[(i + 1) % len(poly)]))
    return m


def panel(half, hole=None, step=STEP):
    """half: [(label, pts)] from the centre top to the centre bottom, right side.
    Returns flat verts, tris, label per vertex."""
    right, labels = [], []
    for lab, pts in half:
        r = resample(pts, step)
        for q in r[:-1]:
            right.append(q)
            labels.append(lab)
    right.append(np.array(half[-1][1][-1], float))
    labels.append(half[-1][0])
    left = [np.array([-q[0], q[1]]) for q in right[::-1]]
    ll = labels[::-1]
    loop = right + left[1:-1]
    lab = labels + ll[1:-1]
    loop = np.array(loop)
    holes = []
    if hole is not None:
        hr = resample(hole, step)
        hl = np.c_[-hr[::-1, 0], hr[::-1, 1]]
        holes = [np.vstack([hr, hl[1:-1]])]
    lo, hi = loop.min(0), loop.max(0)
    grid = []
    j = 0
    y = lo[1]
    while y < hi[1]:
        off = step / 2 if j % 2 else 0
        x = off
        while x < hi[0]:
            grid.append((x, y))
            if x > 1e-6:
                grid.append((-x, y))
            x += step
        y += step * 0.866
        j += 1
    G = np.array(grid)
    ok = inside(loop, G) & (poly_dist(G, loop) > step * 0.55)
    for h in holes:
        ok &= ~inside(h, G) & (poly_dist(G, h) > step * 0.55)
    G = G[ok]
    pts = np.vstack([loop] + holes + [G])
    edges = [(i, (i + 1) % len(loop)) for i in range(len(loop))]
    o = len(loop)
    for h in holes:
        edges += [(o + i, o + (i + 1) % len(h)) for i in range(len(h))]
        lab = lab + ["hole"] * len(h)
        o += len(h)
    lab = lab + [""] * len(G)
    v, _, f, ov, _, _ = delaunay_2d_cdt([Vector(p) for p in pts], edges, [], 0, 1e-6)
    V = np.array([tuple(p) for p in v])
    L = [lab[o[0]] if o else "" for o in ov]
    F = np.array([t for t in f if len(t) == 3])
    c = V[F].mean(1)
    keep = inside(loop, c)
    for h in holes:
        keep &= ~inside(h, c)
    F = F[keep]
    a, b, c2 = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]
    cr = (b[:, 0] - a[:, 0]) * (c2[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c2[:, 0] - a[:, 0])
    F = F[np.abs(cr) > 1e-9]
    cr = cr[np.abs(cr) > 1e-9]
    F[cr < 0] = F[cr < 0][:, ::-1]
    return V, F, L, loop


SEWN = {"shoulder", "seam", "dome"}


def sew(front, back):
    """Join two panels. Returns flat verts, side (+1 back / -1 front / 0 seam), tris, labels."""
    Vf, Ff, Lf, _ = front
    Vb, Fb, Lb, _ = back
    key = {}
    for i, l in enumerate(Lf):
        key[(round(Vf[i, 0], 4), round(Vf[i, 1], 4))] = i
    remap = np.zeros(len(Vb), int)
    flat, side, lab = [tuple(p) for p in Vf], [-1.0] * len(Vf), list(Lf)
    for i, l in enumerate(Lb):
        k = key.get((round(Vb[i, 0], 4), round(Vb[i, 1], 4)))
        if l in SEWN and k is not None and Lf[k] != "":
            remap[i] = k
            side[k] = 0.0
        else:
            remap[i] = len(flat)
            flat.append(tuple(Vb[i]))
            side.append(1.0)
            lab.append(l)
    F = np.vstack([Ff, remap[Fb][:, ::-1]])
    n_front = len(Ff)
    return np.array(flat), np.array(side), F, lab, n_front


# ---------- cloth ----------
def colour(E, n):
    """Greedy edge colouring so each batch can be solved at once without conflicts."""
    used = [0] * n
    out = {}
    for k, (i, j) in enumerate(E):
        m = used[i] | used[j]
        c = 0
        while m >> c & 1:
            c += 1
        used[i] |= 1 << c
        used[j] |= 1 << c
        out.setdefault(c, []).append(k)
    return [np.array(v) for v in out.values()]


def geodesic(flat, E, pins):
    """Nearest pin and the distance to it along the cloth."""
    import heapq
    adj = [[] for _ in flat]
    for i, j in E:
        d = math.dist(flat[i], flat[j])
        adj[i].append((j, d))
        adj[j].append((i, d))
    D = np.full(len(flat), 1e9)
    src = np.zeros(len(flat), int)
    q = []
    for p in pins:
        D[p] = 0
        src[p] = p
        q.append((0.0, int(p)))
    heapq.heapify(q)
    while q:
        d, i = heapq.heappop(q)
        if d > D[i]:
            continue
        for j, l in adj[i]:
            if d + l < D[j] - 1e-9:
                D[j] = d + l
                src[j] = src[i]
                heapq.heappush(q, (d + l, j))
    # mesh paths zig-zag, so blend towards the straight line
    st = np.hypot(*(flat - flat[src]).T)
    return src, np.maximum(st, D * 0.93)


def drape(flat, side, F, pins, targets, depth=0.05, wave=0.012, puff=0.0, steps=200, iters=5, seed=1, stiff=0.25, wave_fn=None, g=3.2, hold=0.10, rim=None):
    """pins: indices, targets: xyz for the pins. Returns the draped xyz (front is -y)."""
    rng = np.random.default_rng(seed)
    n = len(flat)
    E = np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]])
    E = np.unique(np.sort(E, 1), axis=0)
    # bending: vertices opposite a shared edge
    opp = {}
    for t in F:
        for a, b, c in ((t[0], t[1], t[2]), (t[1], t[2], t[0]), (t[2], t[0], t[1])):
            opp.setdefault((min(a, b), max(a, b)), []).append(c)
    B = np.array([o for o in opp.values() if len(o) == 2 and o[0] != o[1]])
    rest = np.hypot(*(flat[E[:, 0]] - flat[E[:, 1]]).T)
    restB = np.hypot(*(flat[B[:, 0]] - flat[B[:, 1]]).T)
    keepB = restB > 1e-4
    B, restB = B[keepB], restB[keepB]
    x = np.zeros((n, 3))
    x[:, 0] = flat[:, 0]
    x[:, 2] = flat[:, 1]
    seam = np.where(side == 0)[0]
    d = np.full(n, 9.0)
    P = flat[seam]
    for i in range(0, n, 512):
        q = flat[i:i + 512]
        d[i:i + 512] = np.sqrt(((q[:, None] - P[None]) ** 2).sum(-1)).min(1)
    prof = np.sqrt(np.clip(d / 0.12, 0, 1))
    x[:, 1] = side * (0.004 + depth * prof)
    x += rng.normal(0, 0.0015, x.shape)
    ph = rng.uniform(0, 6.28, 4)

    def mid(p):
        if wave_fn is not None:
            return wave_fn(p)
        amt = np.clip(-(p[:, 2] + 0.1) / 0.5, 0, 1)
        return wave * amt * (np.sin(p[:, 0] * 17 + ph[0]) + 0.6 * np.sin(p[:, 0] * 31 + ph[1] + p[:, 2] * 4))

    v = np.zeros_like(x)
    pin = np.zeros(n, bool)
    pin[pins] = True
    x0 = x.copy()
    allE = np.vstack([E, B])
    allR = np.r_[rest, restB]
    kk = np.r_[np.ones(len(E)), np.full(len(B), stiff)]
    w = (~pin).astype(float)
    batches = colour(allE, n)
    data = []
    for ix in batches:
        i, j = allE[ix, 0], allE[ix, 1]
        ws = w[i] + w[j]
        ok = ws > 0
        ix, i, j, ws = ix[ok], i[ok], j[ok], ws[ok]
        data.append((i, j, allR[ix], (kk[ix] * w[i] / ws)[:, None], (kk[ix] * w[j] / ws)[:, None]))
    tether, reach = geodesic(flat, E, pins)
    dt = 1 / 60
    fr, bk = side < 0, side > 0
    edge = side == 0
    for s in range(steps):
        ramp = min(1, s / (steps * 0.35))
        v[:, 2] -= g * dt
        if puff:
            fn = np.cross(x[F[:, 1]] - x[F[:, 0]], x[F[:, 2]] - x[F[:, 0]])
            nrm = np.zeros_like(x)
            for k in range(3):
                for ax in range(3):
                    nrm[:, ax] += np.bincount(F[:, k], fn[:, ax], minlength=n)
            ln = np.linalg.norm(nrm, axis=1, keepdims=True) + 1e-9
            v += nrm / ln * puff * dt
        v *= 0.97
        p = x + v * dt
        cur = x0[pins] * (1 - ramp) + targets * ramp
        p[pins] = cur
        for it in range(iters):
            for i, j, r, wi, wj in data:
                dv = p[j] - p[i]
                L = np.sqrt((dv * dv).sum(1)) + 1e-9
                c = dv * ((L - r) / L)[:, None]
                p[i] += c * wi
                p[j] -= c * wj
            # tethers: nothing may hang further from its hanger point than its cut length
            dv = p - p[tether]
            L = np.sqrt((dv * dv).sum(1)) + 1e-9
            over = L > reach * 1.005
            p[over] = p[tether][over] + dv[over] * (reach[over] * 1.005 / L[over])[:, None]
            if hold:
                p[edge, 0] += (flat[edge, 0] * 0.95 - p[edge, 0]) * hold
            m = mid(p)
            p[fr, 1] = np.minimum(p[fr, 1], m[fr] - 0.003)
            p[bk, 1] = np.maximum(p[bk, 1], m[bk] + 0.003)
            p[pins] = cur
        v = (p - x) / dt
        np.clip(v, -3, 3, out=v)
        x = p
    # light smoothing takes the solver noise out but keeps the folds; seams and hems
    # only average along themselves so silhouettes stay clean
    e2 = E[~(rim[E[:, 0]] ^ rim[E[:, 1]])]
    e1 = E[rim[E[:, 0]] ^ rim[E[:, 1]]]
    src_ = np.r_[e2[:, 0], e2[:, 1], np.where(rim[e1[:, 0]], e1[:, 0], e1[:, 1])]
    dst_ = np.r_[e2[:, 1], e2[:, 0], np.where(rim[e1[:, 0]], e1[:, 1], e1[:, 0])]
    deg = np.maximum(np.bincount(dst_, minlength=n), 1)[:, None]
    for k in range(6):
        s = np.stack([np.bincount(dst_, x[src_, ax], minlength=n) for ax in range(3)], 1) / deg
        x = np.where(rim[:, None], x * 0.45 + 0.55 * s, x if k > 2 else x * 0.6 + 0.4 * s)
    return x


def normals(x, F):
    fn = np.cross(x[F[:, 1]] - x[F[:, 0]], x[F[:, 2]] - x[F[:, 0]])
    n = np.zeros_like(x)
    for k in range(3):
        for ax in range(3):
            n[:, ax] += np.bincount(F[:, k], fn[:, ax], minlength=len(x))
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-9)


class Garment:
    """Collects the draped shell plus the pieces stuck on top of it."""

    def __init__(self, name, front_half, back_half, front_hole=None, seed=1, step=STEP):
        self.name = name
        self.front = panel(front_half, front_hole, step)
        self.back = panel(back_half, step=step)
        self.flat, self.side, self.F, self.lab, self.nf = sew(self.front, self.back)
        self.extra = []  # verts, faces, uvflat, isback, material
        self.parts = {}
        self.seed = seed
        lo, hi = self.flat.min(0), self.flat.max(0)
        m = 0.012
        self.box = [lo[0] - m, lo[1] - m, hi[0] + m, hi[1] + m]

    def simulate(self, pins, targets, **kw):
        self.x = drape(self.flat, self.side, self.F, pins, np.asarray(targets), seed=self.seed, rim=np.array([l != "" for l in self.lab]), **kw)
        self.n = normals(self.x, self.F)

    def sel(self, fn):
        return [i for i, (p, l) in enumerate(zip(self.flat, self.lab)) if fn(p, l, self.side[i])]

    def rim(self, back):
        """Edges used by a single triangle of one panel."""
        key = "_rimb" if back else "_rimf"
        if not hasattr(self, key):
            T = self.F[self.nf:] if back else self.F[:self.nf]
            e = np.sort(np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1)
            u, c = np.unique(e, axis=0, return_counts=True)
            setattr(self, key, u[c == 1])
        return getattr(self, key)

    def stand(self, h, thick=.007, flare=.10, puff=0.0, prof=None):
        """A collar that stands up all the way round the neck: one closed, padded band.
        prof: (thicknesses outwards, height) from the inside base over the outside and back in."""
        sides = []
        # the two points where the neck meets the shoulder seams belong to both halves
        ends = sorted(self.sel(lambda p, l, s: l == "shoulder" and s == 0), key=lambda k: abs(self.flat[k][0]))[:2]
        for sd in (-1, 1):
            i = [k for k, (l, s_) in enumerate(zip(self.lab, self.side)) if l == "neck" and (s_ == sd or s_ == 0)] + ends
            sides.append(sorted(i, key=lambda k: self.flat[k][0]))
        loop = [(k, False) for k in sides[0]] + [(k, True) for k in sides[1][::-1]]
        # drop doubled points where the two halves meet at the shoulder
        L = [q for j, q in enumerate(loop) if np.linalg.norm(self.x[q[0]] - self.x[loop[j - 1][0]]) > 1e-5]
        X = np.array([self.x[k] for k, _ in L])
        for _ in range(4):  # the drape leaves small steps in the edge
            X = X * .5 + .25 * (np.roll(X, 1, 0) + np.roll(X, -1, 0))
        c = X.mean(0)
        out = X - c
        out[:, 2] = 0
        out /= np.linalg.norm(out, axis=1, keepdims=True) + 1e-9
        prof = prof or [(0, -.012), (1, .0), (1.25 + puff, h * .30), (1.25 + puff, h * .70), (1, h * .95), (.4, h), (-.4, h), (-1, h * .92), (-1, h * .4), (-.6, -.01)]
        n, V, U, B_ = len(L), [], [], []
        for o, z in prof:
            for j, (k, bk) in enumerate(L):
                V.append(X[j] + out[j] * (thick * o + flare * max(0, z) * .6) + np.array([0, 0, z]))
                U.append((self.flat[k][0], self.flat[k][1] + max(0, z)))
        V, U = np.array(V), np.array(U)
        for back in (False, True):
            T = []
            for r in range(len(prof) - 1):
                for j in range(n):
                    j2 = (j + 1) % n
                    if any(L[q][1] and L[q][0] not in ends for q in (j, j2)) != back:
                        continue
                    a, b, d, e = r * n + j, r * n + j2, (r + 1) * n + j2, (r + 1) * n + j
                    T += [(a, b, d), (a, d, e)]
            T = np.array(T)
            nn = normals(V, T)
            mid = [j for j in range(n) if L[j][1] == back and L[j][0] not in ends][n // 6]
            if nn[2 * n + mid] @ out[mid] < 0:
                T = T[:, ::-1]
            keep = np.unique(T)
            re_ = np.zeros(len(V), int)
            re_[keep] = np.arange(len(keep))
            self.extra.append((V[keep], re_[T], U[keep], back, "fabric"))
            ed = [self.flat[k] for k, bk in L if bk == back]
            # each shoulder point was kept on one side only, but the painted area needs both
            ed = sorted({(round(float(q[0]) * f, 5), round(float(q[1]), 5)) for q in ed for f in (1, -1)})
            pg = [(float(x), float(y) - .004) for x, y in ed] + [(float(x), float(y) + h + .006) for x, y in ed[::-1]]
            self.parts.setdefault(("b_" if back else "") + "collar", []).append([[round(a, 4) for a in q] for q in pg])

    def surf(self, q, back=False, off=0.0):
        """Flat point -> draped surface point."""
        T = self.F[self.nf:] if back else self.F[:self.nf]
        A, B, C = self.flat[T[:, 0]], self.flat[T[:, 1]], self.flat[T[:, 2]]
        d = (B[:, 1] - C[:, 1]) * (A[:, 0] - C[:, 0]) + (C[:, 0] - B[:, 0]) * (A[:, 1] - C[:, 1])
        a = ((B[:, 1] - C[:, 1]) * (q[0] - C[:, 0]) + (C[:, 0] - B[:, 0]) * (q[1] - C[:, 1])) / d
        b = ((C[:, 1] - A[:, 1]) * (q[0] - C[:, 0]) + (A[:, 0] - C[:, 0]) * (q[1] - C[:, 1])) / d
        c = 1 - a - b
        mn = np.minimum(np.minimum(a, b), c)
        k = int(np.argmax(mn))
        t, w = T[k], np.array([a[k], b[k], c[k]])
        q = np.asarray(q, float)
        if mn[k] < -1e-6:
            # outside the pattern (collars over the neck hole): slide along the closest edge
            E = self.rim(back)
            P0, P1 = self.flat[E[:, 0]], self.flat[E[:, 1]]
            d_ = P1 - P0
            u = np.clip(((q - P0) * d_).sum(1) / np.maximum((d_ * d_).sum(1), 1e-12), 0, 1)
            e = int(np.argmin(((P0 + d_ * u[:, None] - q) ** 2).sum(1)))
            t, w = E[e], np.array([1 - u[e], u[e]])
        # and carry on flat from there
        gap = q - w @ self.flat[t]
        p = w @ self.x[t] + np.array([gap[0], 0, gap[1]])
        n = w @ self.n[t]
        # fade to straight front/back there too, so collars stay smooth
        k = min(1, np.hypot(*gap) / .012)
        n = n / (np.linalg.norm(n) + 1e-9) * (1 - k) + np.array([0, 1.0 if back else -1.0, 0]) * k
        n /= np.linalg.norm(n) + 1e-9
        return p + n * off, n

    def patch(self, name, poly, off=0.004, back=False, mat="fabric", step=0.014, lift=None, roll=True):
        """Stick a flat polygon onto the surface with a rolled edge so it reads as a layer."""
        poly = np.array(poly, float)
        self.parts.setdefault(("b_" if back else "") + name, []).append([[round(float(a), 4) for a in p] for p in poly])
        r = np.vstack([resample([poly[i], poly[(i + 1) % len(poly)]], step)[:-1] for i in range(len(poly))])
        lo, hi = r.min(0), r.max(0)
        g = np.array([(x, y) for x in np.arange(lo[0], hi[0], step) for y in np.arange(lo[1], hi[1], step)] or [(9, 9)])
        g = g[inside(r, g)] if len(g) else g
        if len(g):
            g = g[poly_dist(g, r) > step * 0.5]
        pts = np.vstack([r, g]) if len(g) else r
        v, _, f, _, _, _ = delaunay_2d_cdt([Vector(p) for p in pts], [(i, (i + 1) % len(r)) for i in range(len(r))], [], 0, 1e-6)
        V = np.array([tuple(p) for p in v])
        T = np.array([t for t in f if len(t) == 3])
        T = T[inside(r, V[T].mean(1))]
        e = poly_dist(V, r)
        verts = []
        for q, dd in zip(V, e):
            o = off + (lift(q) if lift else 0)
            if roll and dd < 1e-5:
                o = 0.0006 + (lift(q) if lift else 0) * 0.75
            verts.append(self.surf(q, back, o)[0])
        verts = np.array(verts)
        nn = normals(verts, T).mean(0)
        want = self.surf(V.mean(0), back)[1]
        if nn @ want < 0:
            T = T[:, ::-1]
        self.extra.append((verts, T, V, back, mat))

    def cord(self, pts, r, back=False, off=0.005, mat="cord", sides=6):
        path = [tuple(self.surf(np.array(p[:2]), back, off + (p[2] if len(p) > 2 else 0))[0]) for p in pts]
        v, f = tube(path, r, sides)
        tri = []
        for q in f:
            for i in range(1, len(q) - 1):
                tri.append((q[0], q[i], q[i + 1]))
        self.extra.append((np.array(v), np.array(tri), np.tile(pts[0][:2], (len(v), 1)), back, mat))

    def button(self, p, r=0.0065, back=False, mat="metal", off=0.006):
        c, n = self.surf(np.array(p), back, off)
        t = np.cross(n, [0, 0, 1.0])
        t /= np.linalg.norm(t)
        b = np.cross(n, t)
        k = 12
        ring = [c + (t * math.cos(6.283 * i / k) + b * math.sin(6.283 * i / k)) * r - n * 0.002 for i in range(k)]
        ring2 = [c + (t * math.cos(6.283 * i / k) + b * math.sin(6.283 * i / k)) * r * 0.8 + n * 0.0015 for i in range(k)]
        v = np.array(ring + ring2 + [c + n * 0.0008])
        T = []
        for i in range(k):
            j = (i + 1) % k
            T += [(i, j, k + j), (i, k + j, k + i), (k + i, k + j, 2 * k)]
        T = np.array(T)
        if normals(v, T)[2 * k] @ n < 0:
            T = T[:, ::-1]
        self.extra.append((v, T, np.tile(p, (len(v), 1)), back, mat))

    def uv(self, flat, back):
        x0, y0, x1, y1 = self.box
        u = (flat[:, 0] - x0) / (x1 - x0)
        if back:
            u = 1 + (1 - u)
        return np.c_[u * 0.5, (flat[:, 1] - y0) / (y1 - y0)]

    def build(self, low_tris=520, displace=None):
        if displace:
            self.x = self.x + self.n * np.array([displace(p, l, s) for p, l, s in zip(self.flat, self.lab, self.side)])[:, None]
            self.n = normals(self.x, self.F)
        # collars stand above the body pattern: grow the texture area so they are on it too
        for _, _, fl, bk, m in self.extra:
            if m == "fabric":
                fl = np.asarray(fl, float)
                self.box = [min(self.box[0], fl[:, 0].min() - .004), min(self.box[1], fl[:, 1].min() - .004), max(self.box[2], fl[:, 0].max() + .004), max(self.box[3], fl[:, 1].max() + .004)]
        mats = [material("fabric"), material("metal", (0.75, 0.7, 0.6), 0.35, 1), material("cord", (0.9, 0.9, 0.9)), material("button", (0.9, 0.88, 0.8), 0.4)]
        idx = {"fabric": 0, "metal": 1, "cord": 2, "button": 3}
        # front/back faces need their own UVs at the shared seam, so split there
        objs = []
        vf = self.F[:self.nf]
        vb = self.F[self.nf:]
        used_b = np.unique(vb)
        rb = np.zeros(len(self.x), int)
        rb[used_b] = np.arange(len(used_b)) + len(self.x)
        V = np.vstack([self.x, self.x[used_b]])
        U = np.vstack([self.uv(self.flat, False), self.uv(self.flat[used_b], True)])
        shell = mesh_object(self.name + "_shell", V, np.vstack([vf, rb[vb]]), U, mats=mats, face_mats=[0] * len(self.F))
        nrm = np.vstack([self.n, self.n[used_b]])
        shell.data.normals_split_custom_set_from_vertices([tuple(q) for q in nrm])
        objs.append(shell)
        for i, (v, f, fl, bk, m) in enumerate(self.extra):
            objs.append(mesh_object(f"{self.name}_x{i}", v, f, self.uv(np.asarray(fl, float), bk), mats=mats, face_mats=[idx[m]] * len(f)))
        hi = join(objs, self.name)
        bake_ao(hi)
        # drop unused / loose verts from the split
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.mesh.delete_loose()
        bpy.ops.object.mode_set(mode="OBJECT")
        lo = duplicate_decimated(hi, self.name + "_low", min(1, low_tris / len(hi.data.polygons)))
        export(os.path.join(OUT, f"{self.name}.glb"), [hi, lo])
        rd = lambda a: [[round(float(c), 4) for c in p] for p in a]
        META[self.name] = dict(
            box=[round(float(b), 4) for b in self.box], parts=self.parts,
            **{k: (rd(v) if isinstance(v, (list, tuple, np.ndarray)) and len(v) and hasattr(v[0], "__len__") else v) for k, v in getattr(self, "info", {}).items()})
        print(f"{self.name}: {len(hi.data.vertices)} verts, {len(hi.data.polygons)} tris, low {len(lo.data.polygons)}", flush=True)


# ---------- tops ----------
def band(cv, w, inner_sign=1):
    """Offset strip along a neckline polyline (right half), returns a closed symmetric polygon."""
    cv = np.array(cv)
    full = np.vstack([np.c_[-cv[::-1, 0], cv[::-1, 1]][:-1], cv])
    t = np.gradient(full, axis=0)
    t /= np.linalg.norm(t, axis=1, keepdims=True)
    nn = np.c_[t[:, 1], -t[:, 0]] * inner_sign
    return np.vstack([full, (full + nn * w)[::-1]])


def top(name, nw=.088, nf=.092, nb=.022, sh=(.235, -.05), co=(.42, -.205), ci=(.315, -.325), pit=(.272, -.25), hem=(.268, -.72),
        hood=False, rib=.017, seed=1, sleeves=True, depth=.05, waist=None, hemcurve=0.0, hang=.205, hemF=None, armhole=None, neck=None, step=STEP, **sim):
    """hemF: another hemline for the front (side to centre). neck: another front neckline (centre to shoulder). armhole: points between sh and pit when there are no sleeves."""
    neckF = curve((0, -nf), (nw * .62, -nf * .74), (nw * .97, -nf * .2), (nw, 0)) if nf < .2 else [(0, -nf), (nw * .55, -nf * .5), (nw, 0)]
    neckF = neck or neckF
    neckB = curve((0, -nb), (nw * .6, -nb * .8), (nw, 0))
    side = [pit] + ([waist] if waist else []) + [hem]
    side = curve(*side) if waist else side
    hemline = curve(hem, (hem[0] * .55, hem[1] - hemcurve * .85), (0, hem[1] - hemcurve)) if hemcurve else [hem, (0, hem[1] - .004)]
    if sleeves:
        arm = [("shoulder", curve((nw, 0), ((nw + sh[0]) / 2, sh[1] * .42), sh)), ("seam", curve(sh, ((sh[0] * .45 + co[0] * .55), (sh[1] * .55 + co[1] * .45)), co)),
               ("cuff", [co, ci]), ("seam", [ci, pit]), ("seam", side)]
    else:
        arm = [("shoulder", [(nw, 0), sh]), ("cuff", curve(sh, *(armhole or [(sh[0] - .012, (sh[1] + pit[1]) / 2)]), pit)), ("seam", side)]
    if hood:
        dome = [("dome", curve((0, .285), (.075, .272), (.128, .205), (.138, .10), (.112, .02), (.118, -.012)))]
        opening = curve((0, .235), (.05, .222), (.083, .16), (.085, .07), (.06, -.02), (0, -.095))
        arm[0] = ("shoulder", curve((.118, -.012), ((.118 + sh[0]) / 2, sh[1] * .55), sh))
        g = Garment(name, dome + arm + [("hem", hemF or hemline)], dome + arm + [("hem", hemline)], front_hole=opening, seed=seed, step=step)
        neckF = opening
    else:
        g = Garment(name, [("neck", neckF)] + arm + [("hem", hemF or hemline)], [("neck", neckB)] + arm + [("hem", hemline)], seed=seed, step=step)
    pins = g.sel(lambda p, l, s: l in ("shoulder", "neck", "dome") and abs(p[0]) <= hang and (s == 0 or l == "neck"))
    if hood:
        pins = g.sel(lambda p, l, s: (l == "shoulder" and abs(p[0]) <= hang) or (l == "dome" and p[1] > .16))
    tg = []
    for i in pins:
        p, s = g.flat[i], g.side[i]
        if hood and p[1] > .05:
            tg.append((p[0] * .93, .035 + .10 * (p[1] - .05), p[1] * .80))
        else:
            k = .965
            yy = s * .028 * (1 - (abs(p[0]) / nw) ** 2) if abs(p[0]) < nw else 0
            tg.append((p[0] * k, yy, p[1]))
    g.simulate(pins, tg, depth=depth, **sim)
    g.info = dict(neckF=neckF, neckB=neckB, sh=[sh], co=[co], ci=[ci], pit=[pit], hem=[hem], kind="top", hood=hood, sleeves=sleeves)
    if rib and not hood:
        g.patch("neckrib", band(neckF, rib), .0025, step=.008)
        g.patch("neckrib", band(neckB, rib), .0025, back=True, step=.008)
    return g


LS = dict(co=(.425, -.585), ci=(.342, -.612), pit=(.278, -.262))


def m(poly):
    return [(-x, y) for x, y in poly]


def collar(g, nw, nf, spread=.075, drop=.075, stand=.03):
    """Folded shirt collar: two leaves in front and the turned-over back."""
    leaf = [(.004, -nf + .004), (nw * .62, -nf * .64), (nw * 1.0, .012), (nw * .72, stand), (nw * 1.0, stand + .002), (nw + .03, -.012),
            (nw + .012, -nf * .72), (spread, -nf - drop * .55)]
    lift = lambda q: .010 + max(0, q[1] + .02) * .18
    for pl in (leaf, m(leaf)):
        g.patch("collar", pl, .004, lift=lift)
    bk = [(0, stand + .004), (nw * .75, stand), (nw + .03, -.012), (nw * .7, -.05), (0, -.058)]
    g.patch("collar", bk + [(-x, y) for x, y in bk[::-1][1:-1]], .004, back=True, lift=lambda q: .008)


def placket(g, top_, bottom, w=.017, name="placket"):
    g.patch(name, [(-w, top_), (w, top_), (w, bottom), (-w, bottom)], .003)


def rect(cx, cy, w, h, cut=0.0, point=0.0):
    a = [(cx - w / 2, cy + h / 2), (cx + w / 2, cy + h / 2), (cx + w / 2, cy - h / 2 + cut)]
    if cut:
        a.append((cx + w / 2 - cut, cy - h / 2 - point))
    if point:
        a.append((cx, cy - h / 2 - point - .0))
    if cut:
        a.append((cx - w / 2 + cut, cy - h / 2 - point))
    a.append((cx - w / 2, cy - h / 2 + cut))
    return a


def tee():
    top("tee").build()


def babytee():
    top("babytee", nw=.082, sh=(.18, -.04), co=(.29, -.135), ci=(.225, -.215), pit=(.205, -.205), hem=(.20, -.50), waist=(.182, -.36), hang=.17, seed=5).build()


def longsleeve():
    top("longsleeve", **LS, seed=2).build()


def tank():
    top("tank", nw=.085, nf=.15, nb=.07, sh=(.135, -.012), pit=(.235, -.27), hem=(.24, -.70), sleeves=False, hang=.14, seed=3, rib=.012).build()


def crewneck():
    top("crewneck", nw=.092, nf=.08, sh=(.255, -.055), co=(.455, -.575), ci=(.365, -.612), pit=(.30, -.275), hem=(.285, -.69), rib=.023, seed=4, depth=.06, stiff=.4, puff=1.2).build()


def hoodie():
    g = top("hoodie", sh=(.255, -.06), co=(.455, -.58), ci=(.365, -.617), pit=(.30, -.285), hem=(.285, -.70), hood=True, seed=6, depth=.06, stiff=.4, puff=1.2)
    pk = [(-.10, -.44), (.10, -.44), (.175, -.56), (.175, -.655), (-.175, -.655), (-.175, -.56)]
    g.patch("pocket", pk, .008)
    for s in (-1, 1):
        g.cord([(s * .032, -.085, .004), (s * .04, -.13, .006), (s * .043, -.20, .004), (s * .047, -.27, .004)], .0033)
        g.button((s * .032, -.083), .006)
    g.build()


def ziphoodie():
    g = top("ziphoodie", sh=(.255, -.06), co=(.455, -.58), ci=(.365, -.617), pit=(.30, -.285), hem=(.285, -.70), hood=True, seed=8, depth=.06, stiff=.4, puff=1.2)
    for s in (-1, 1):
        g.patch("pocket", [(s * .022, -.45), (s * .10, -.45), (s * .175, -.56), (s * .175, -.655), (s * .022, -.655)][::s], .007)
        g.cord([(s * .032, -.10, .004), (s * .042, -.16, .006), (s * .045, -.25, .004)], .0033)
    g.patch("zip", [(-.011, -.096), (.011, -.096), (.011, -.695), (-.011, -.695)], .005)
    g.cord([(0, y, .003) for y in np.linspace(-.10, -.69, 34)], .0026, mat="metal", sides=5)
    g.patch("pull", [(-.005, -.118), (.005, -.118), (.004, -.15), (-.004, -.15)], .010, mat="metal")
    g.build()


def buttonup():
    g = top("buttonup", nw=.078, nf=.07, sh=(.245, -.05), co=(.43, -.585), ci=(.345, -.612), pit=(.285, -.265), hem=(.272, -.72), hemcurve=.05, rib=0, seed=9)
    placket(g, -.07, -.765)
    g.patch("chest", rect(.115, -.27, .11, .125, .0, .014), .0035)
    collar(g, .078, .07)
    for y in np.linspace(-.12, -.68, 7):
        g.button((0, y), .0055, mat="button")
    g.build()


def bowling():
    g = top("bowling", nw=.080, nf=.10, sh=(.25, -.052), co=(.425, -.225), ci=(.32, -.345), pit=(.285, -.262), hem=(.282, -.71), rib=0, seed=10)
    placket(g, -.10, -.71)
    g.patch("chest", rect(.115, -.27, .11, .125), .0035)
    collar(g, .080, .10, spread=.10, drop=.07)
    for y in np.linspace(-.17, -.64, 5):
        g.button((0, y), .006, mat="button")
    g.build()


def polo():
    g = top("polo", nw=.078, nf=.07, sh=(.232, -.05), co=(.40, -.20), ci=(.302, -.315), pit=(.266, -.25), hem=(.262, -.71), rib=0, seed=11)
    placket(g, -.07, -.235, .016)
    collar(g, .078, .07, spread=.07, drop=.06)
    for y in (-.115, -.165, -.21):
        g.button((0, y), .005, mat="button")
    g.build()


def trucker():
    g = top("trucker", nw=.080, nf=.065, sh=(.25, -.055), co=(.435, -.58), ci=(.34, -.612), pit=(.292, -.275), hem=(.262, -.60), rib=0, seed=12, depth=.06, stiff=.75, puff=1.6)
    placket(g, -.065, -.60, .02)
    for s in (-1, 1):
        g.patch("flap", [(s * .055, -.225), (s * .185, -.225), (s * .185, -.268), (s * .12, -.292), (s * .055, -.268)][::s], .007)
        g.button((s * .12, -.268), .006, off=.012)
    g.patch("hemband", [(-.258, -.562), (.258, -.562), (.258, -.598), (-.258, -.598)], .005)
    collar(g, .080, .065, spread=.085, drop=.07)
    for y in np.linspace(-.11, -.58, 6):
        g.button((0, y), .0075)
    g.build()


def bomber():
    g = top("bomber", nw=.088, nf=.062, sh=(.265, -.06), co=(.45, -.575), ci=(.355, -.61), pit=(.31, -.285), hem=(.27, -.67), rib=0, seed=13, depth=.075, stiff=.8, puff=3.5, waist=(.30, -.56))
    g.stand(.034, .0055)
    g.patch("zip", [(-.012, -.062), (.012, -.062), (.012, -.665), (-.012, -.665)], .005)
    for y in np.linspace(-.12, -.63, 7):
        g.button((0, y), .0075, off=.009)
    for s in (-1, 1):
        g.patch("welt", [(s * .125, -.42), (s * .145, -.415), (s * .175, -.545), (s * .155, -.55)][::s], .005)
    g.build()


def puffer():
    g = top("puffer", nw=.088, nf=.05, sh=(.27, -.06), co=(.47, -.575), ci=(.355, -.615), pit=(.318, -.29), hem=(.302, -.68), rib=0, seed=14, depth=.10, stiff=.8, puff=9, steps=200)
    sp = .088

    def baffle(p, l, s):
        # rows follow the body across the torso and the sleeve axis down the arms
        ax, ay = .27, -.06
        dx, dy = .4125 - ax, -.595 - ay
        L = math.hypot(dx, dy)
        on = abs(p[0]) > .30 + (p[1] + .29) * -.02 or abs(p[0]) > .27 and p[1] > -.29
        t = ((abs(p[0]) - ax) * dx + (p[1] - ay) * dy) / L if on else -p[1]
        k = abs(math.sin(math.pi * t / sp)) ** .55
        return (.024 * k - .004) * (0.25 if s == 0 else 1)

    g.x = g.x + g.n * np.array([baffle(p, l, s) for p, l, s in zip(g.flat, g.lab, g.side)])[:, None]
    g.n = normals(g.x, g.F)
    g.stand(.055, .012, puff=.5)
    g.patch("zip", [(-.011, -.052), (.011, -.052), (.011, -.675), (-.011, -.675)], .006)
    g.cord([(0, y, .003) for y in np.linspace(-.055, -.67, 38)], .0028, mat="metal", sides=5)
    g.info["sp"] = sp
    g.build(low_tris=2200)


def coat():
    g = top("coat", nw=.085, nf=.20, sh=(.25, -.055), co=(.43, -.61), ci=(.34, -.64), pit=(.295, -.28), hem=(.335, -1.08), rib=0, seed=15, depth=.07, stiff=.6, puff=1.5, wave=.018)
    placket(g, -.21, -1.07, .004, "front")
    for s in (-1, 1):
        g.patch("lapel", [(s * .004, -.215), (s * .088, .006), (s * .125, -.06), (s * .105, -.095), (s * .150, -.112), (s * .035, -.33), (s * .004, -.34)][::s], .008, lift=lambda q: .006)
        g.patch("welt", [(s * .13, -.60), (s * .155, -.595), (s * .195, -.735), (s * .17, -.74)][::s], .006)
    bk = [(0, .03), (.065, .028), (.115, -.02), (.07, -.055), (0, -.065)]
    g.patch("lapel", bk + [(-x, y) for x, y in bk[::-1][1:-1]], .005, back=True, lift=lambda q: .008)
    for y in (-.36, -.46, -.56, -.66):
        for s in (-1, 1):
            g.button((s * .055, y), .011, mat="button", off=.008)
    belt = [(-.285, -.50), (.285, -.50), (.287, -.545), (-.287, -.545)]
    g.patch("belt", belt, .010)
    g.patch("belt", belt, .010, back=True)
    g.build()


def dress():
    g = top("dress", nw=.09, nf=.12, nb=.05, sh=(.165, -.03), co=(.255, -.115), ci=(.205, -.20), pit=(.198, -.195), hem=(.33, -1.02), waist=(.168, -.40), rib=.01, seed=16, hang=.155, wave=.035, stiff=.12)
    g.build()


# ---------- bottoms ----------
def pants(name, w=.205, hip=(.265, -.21), ho=(.255, -1.02), hi=(.05, -1.03), knee=None, crotch=-.32, seed=21, depth=.05, iknee=None, **sim):
    """knee and iknee: extra points on the outer and inner leg seam."""
    outer = curve((w, 0), ((w + hip[0]) / 2 + .008, hip[1] * .5), hip, *([knee] if knee else []), ho)
    half = [("waist", [(0, 0), (w, 0)]), ("seam", outer), ("cuff", [ho, hi]), ("seam", curve(hi, iknee or (hi[0] * .45, (hi[1] + crotch) / 2), (0, crotch)))]
    g = Garment(name, half, half, seed=seed)
    pins = g.sel(lambda p, l, s: l == "waist" or (s == 0 and p[1] > -.001))
    tg = [(g.flat[i][0] * .97, g.side[i] * (.004 + .022 * max(0, 1 - abs(abs(g.flat[i][0]) - .14) / .10)), g.flat[i][1] - .006 * math.cos(g.flat[i][0] * 22)) for i in pins]
    g.simulate(pins, tg, depth=depth, **sim)
    g.info = dict(kind="pants", w=[(w, 0)], hip=[hip], ho=[ho], hi=[hi], crotch=[(0, crotch)])
    return g


def waistband(g, w, h=.038, loops=True, fly=True):
    for b in (False, True):
        g.patch("waistband", [(-w * .99, .0), (w * .99, 0), (w * 1.02, -h), (-w * 1.02, -h)], .004, back=b)
    if loops:
        for x in (-.12, .12):
            g.patch("loop", rect(x, -h / 2 - .003, .012, h + .012), .009, step=.008)
        for x in (-.13, 0, .13):
            g.patch("loop", rect(x, -h / 2 - .003, .012, h + .012), .009, back=True, step=.008)
    if fly:
        g.button((0, -h / 2), .008, off=.009)


def backpockets(g, y=-.155, w=.135, h=.15):
    for s in (-1, 1):
        cx = s * .115
        g.patch("backpocket", [(cx - w / 2, y + h / 2), (cx + w / 2, y + h / 2), (cx + w / 2 * .92, y - h / 2 + .02), (cx, y - h / 2 - .008), (cx - w / 2 * .92, y - h / 2 + .02)], .005, back=True)


def jeans():
    g = pants("jeans", stiff=.55)
    waistband(g, .205)
    backpockets(g)
    for s in (-1, 1):
        for q in ((.06, -.045), (.195, -.115)):
            g.button((s * q[0], q[1]), .0038, off=.003)
    g.build()


def baggy():
    g = pants("baggy", w=.215, hip=(.29, -.24), ho=(.325, -1.05), hi=(.045, -1.06), crotch=-.36, seed=22, stiff=.55, depth=.06)
    waistband(g, .215)
    backpockets(g, y=-.17, w=.15, h=.17)
    g.build()


def cargos():
    g = pants("cargos", w=.21, hip=(.28, -.23), ho=(.28, -1.03), hi=(.05, -1.04), crotch=-.34, seed=23, stiff=.45, depth=.055)
    waistband(g, .21)
    backpockets(g)
    for s in (-1, 1):
        c = s * .205
        g.patch("cargo", [(c - .065, -.46), (c + .065, -.46), (c + .065, -.64), (c - .065, -.64)], .014)
        g.patch("cargoflap", [(c - .069, -.445), (c + .069, -.445), (c + .069, -.49), (c - .069, -.49)], .020)
        for k in (-.045, .045):
            g.button((c + k, -.475), .006, off=.024)
        g.patch("cargo", [(c - .065, -.46), (c + .065, -.46), (c + .065, -.64), (c - .065, -.64)], .012, back=True)
    g.build()


def sweats():
    g = pants("sweats", w=.20, hip=(.265, -.22), ho=(.185, -1.0), hi=(.065, -1.005), knee=(.255, -.62), crotch=-.34, seed=24, stiff=.35, depth=.065, puff=1.5)
    waistband(g, .20, .045, loops=False, fly=False)
    for s in (-1, 1):
        g.cord([(s * .012, -.03, .003), (s * .02, -.08, .008), (s * .026, -.17, .004)], .0032)
    g.build()


def shorts():
    g = pants("shorts", w=.205, hip=(.272, -.21), ho=(.295, -.52), hi=(.03, -.53), crotch=-.31, seed=25, stiff=.3, wave=.016)
    waistband(g, .205, .04, loops=False, fly=False)
    for s in (-1, 1):
        g.cord([(s * .012, -.025, .003), (s * .02, -.07, .008), (s * .024, -.13, .004)], .003)
    g.build()


def skirt():
    w = .18
    half = [("waist", [(0, 0), (w, 0)]), ("seam", curve((w, 0), (.225, -.14), (.275, -.42))), ("hem", curve((.275, -.42), (.15, -.435), (0, -.44)))]
    g = Garment("skirt", half, half, seed=26)
    pins = g.sel(lambda p, l, s: l == "waist" or (s == 0 and p[1] > -.001))
    g.simulate(pins, [(g.flat[i][0] * .97, g.side[i] * .02, g.flat[i][1]) for i in pins], depth=.05,
               hold=.02, wave_fn=lambda p: .028 * np.clip(-(p[:, 2] + .05) / .35, 0, 1) * np.sign(np.sin(p[:, 0] * 48)) * np.abs(np.sin(p[:, 0] * 48)) ** .6, stiff=.2)
    g.info = dict(kind="skirt", w=[(w, 0)], hem=[(.275, -.42)])
    waistband(g, w, .035, loops=False, fly=False)
    g.build()


ALL = [tee, babytee, longsleeve, tank, crewneck, hoodie, ziphoodie, buttonup, bowling, polo, trucker, bomber, puffer, coat, dress,
       jeans, baggy, cargos, sweats, shorts, skirt]

def cli(fns, script):
    """Run every garment in its own process; they are independent, so use every core.
    `script --one NAME OUT.json` builds a single one. Results land in garment-meta.json."""
    import subprocess
    import tempfile
    from concurrent.futures import ThreadPoolExecutor

    script = os.path.abspath(script)
    os.makedirs(OUT, exist_ok=True)
    if len(sys.argv) > 2 and sys.argv[1] == "--one":
        reset()
        next(f for f in fns if f.__name__ == sys.argv[2])()
        json.dump(META, open(sys.argv[3], "w"))
        sys.exit()
    want = [f.__name__ for f in fns if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]]
    tmp = tempfile.mkdtemp()

    def run(n):
        r = subprocess.run([sys.executable, script, "--one", n, f"{tmp}/{n}.json"], capture_output=True, text=True)
        out = [l for l in r.stdout.splitlines() if l.startswith(n + ":") or "not valid" in l]
        print("\n".join(out) if r.returncode == 0 else f"{n} FAILED\n{r.stderr[-1500:]}", flush=True)

    with ThreadPoolExecutor(os.cpu_count()) as ex:
        list(ex.map(run, want))
    mp = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../src/data/garment-meta.json")
    meta = json.load(open(mp)) if os.path.exists(mp) else {}
    for n in want:
        if os.path.exists(f"{tmp}/{n}.json"):
            meta.update(json.load(open(f"{tmp}/{n}.json")))
    json.dump(meta, open(mp, "w"), separators=(",", ":"), sort_keys=True)


if __name__ == "__main__":
    cli(ALL, __file__)
