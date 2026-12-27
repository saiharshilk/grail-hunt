"""Shoes, bags, hats and hangers. Same UV contract as the garments: material "main" is
painted by the game, every other material is a flat colour slot the item data fills in.

  python tools/blender/props.py
"""
import math
import os
import sys
from types import SimpleNamespace

import bpy  # noqa: F401
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../public/models")


def interp(t, xs, ys):
    """Smooth interpolation through keyed values (monotone-ish cosine blend)."""
    xs = np.asarray(xs, float)
    ys = np.asarray(ys, float)
    i = np.clip(np.searchsorted(xs, t) - 1, 0, len(xs) - 2)
    u = np.clip((t - xs[i]) / (xs[i + 1] - xs[i]), 0, 1)
    d = np.gradient(ys, xs)
    h = xs[i + 1] - xs[i]
    u2, u3 = u * u, u * u * u
    return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h * d[i] + (-2 * u3 + 3 * u2) * ys[i + 1] + (u3 - u2) * h * d[i + 1]


def grid_faces(nu, nv, flip=False, off=0, wrap=False):
    f = []
    for i in range(nu - 1):
        for j in range(nv if wrap else nv - 1):
            a, b = i * nv + j, i * nv + (j + 1) % nv
            c, d = (i + 1) * nv + (j + 1) % nv, (i + 1) * nv + j
            q = (a + off, b + off, c + off, d + off)
            f.append(q[::-1] if flip else q)
    return f


MAT = {
    "main": ((.8, .8, .8), .7, 0), "sole": ((.95, .95, .93), .6, 0), "outsole": ((.75, .72, .68), .7, 0), "lace": ((.95, .95, .95), .9, 0),
    "inner": ((.25, .24, .24), .95, 0), "trim": ((.45, .28, .16), .55, 0), "metal": ((.85, .72, .42), .28, 1), "wood": ((.62, .42, .24), .5, 0),
}


def mt(n):
    return material(n, *MAT[n])


# ---------- shoes ----------
def shoe(name, L=.285, width=(.030, .034, .036, .035, .034, .041, .047, .045, .034, .010), top=(.085, .088, .080, .070, .076, .072, .060, .052, .046, .030),
         collar=.40, open_w=.62, sole_h=(.028, .028, .027, .026, .026, .026, .026, .026, .027, .030), flare=.005, laces=5, lug=0, sculpt=0.0, tongue=.018, apron=False, shaft=0.0, out_frac=.3,
         mold=None, sole=None, extra=None, low=1500, eye=.27, lift=None):
    """mold(t, s, y, z) reshapes the upper, sole(ctx) replaces the standard sole, extra(ctx) adds parts,
    lift(t) raises the whole foot (rockers). ctx has parts T X W S H and section(i, s)."""
    xs = np.linspace(0, 1, len(width))
    N, M = 44, 13
    parts = []
    T = np.linspace(0, 1, N)
    T = 0.5 - 0.5 * np.cos(np.pi * T)  # denser at heel and toe
    W = interp(T, xs, width)
    H = interp(T, xs, top)
    S = interp(T, xs, sole_h)
    # elliptical toe and heel in plan, domed toe in profile
    k = np.clip((T - .80) / .20, 0, 1)
    W = np.where(T > .80, np.interp(.80, T, W) * np.sqrt(np.clip(1 - k**2.3, 0, 1)), W)
    H = np.where(T > .80, np.interp(.80, T, H) * (1 - .30 * k) * np.clip(1 - k**5, 0, 1) ** .5, H)
    k = np.clip((.13 - T) / .13, 0, 1)
    W = W * (.30 + .70 * np.sqrt(np.clip(1 - k**2.4, 0, 1)))
    # how far each side climbs (1 = meets at the centre line)
    lace_end = collar + eye
    if lift:
        S = S + np.array([lift(t) for t in T])
    reach = np.where(T < collar, open_w, np.interp(T, [collar, collar + .05, lace_end - .03, lace_end], [open_w, .80, .86, 1.0]))
    if apron:
        reach = np.where(T < collar, open_w, np.interp(T, [collar, collar + .04], [open_w, 1.0]))
    back = np.interp(T, [0, .03, .09], [1, .9, 0])
    reach = np.maximum(reach, back * (open_w))
    X = (T - .5) * L

    def section(i, s):
        """s: 0 at the sole, 1 at the centre top."""
        a = s * math.pi / 2
        e = 0.72
        y = W[i] * math.copysign(abs(math.cos(a)) ** e, math.cos(a))
        h = H[i]
        z = S[i] + (h) * abs(math.sin(a)) ** (0.82)
        # the ankle leans in above the footbed
        if T[i] < collar + .2:
            y *= 1 - .10 * s
        return mold(T[i], s, y, z) if mold else (y, z)

    for sgn in (1, -1):
        v, uv = [], []
        for i in range(N):
            for j in range(M):
                s = j / (M - 1) * reach[i]
                y, z = section(i, s)
                x = X[i]
                if shaft and T[i] < collar + .02:
                    pass
                v.append((x, sgn * y, z))
                uv.append((T[i], s))
        parts.append(mesh_object("up", v, grid_faces(N, M, flip=sgn > 0), uv, mt("main")))
        # inner lining, slightly inset
        k = int(np.searchsorted(T, lace_end if not apron else collar + .03))
        v2 = []
        for i in range(k):
            for j in range(M):
                s = j / (M - 1) * reach[i]
                y, z = section(i, s)
                v2.append((X[i] + (.004 if i == 0 else 0), sgn * max(0, y - .0042), z - .0006))
        parts.append(mesh_object("in", v2, grid_faces(k, M, flip=sgn < 0), [(.5, .5)] * len(v2), mt("inner")))
        # padded collar / eyestay edge
        path = []
        for i in range(k if not apron else k + 1):
            y, z = section(min(i, N - 1), reach[i])
            path.append((X[i], sgn * (y - .002), z))
        tv, tf = tube(path, .0032 if not apron else .0022, 7)
        parts.append(mesh_object("rim", tv, tf, [(min(.99, (p[0] / L + .5)), .02) for p in tv], mt("main")))
    # heel cap closing the back
    v, uv = [], []
    for j in range(M):
        s = j / (M - 1) * reach[0]
        y, z = section(0, s)
        for k in range(7):
            q = k / 6 * 2 - 1
            v.append((X[0] - .0035 * (1 - q * q), y * q, z))
            uv.append((.005, s))
    parts.append(mesh_object("heel", v, grid_faces(M, 7, flip=True), uv, mt("main")))
    # footbed
    v = []
    for i in range(N):
        for q in (-1, 0, 1):
            v.append((X[i], q * W[i] * .92, S[i] + .008))
    parts.append(mesh_object("bed", v, grid_faces(N, 3, flip=False), [(.5, .5)] * len(v), mt("inner")))
    # tongue and laces
    if laces:
        i0, i1 = np.searchsorted(T, collar - .045), np.searchsorted(T, lace_end)
        v = []
        rows = list(range(i0, i1 + 1))
        for r, i in enumerate(rows):
            f = r / (len(rows) - 1)
            for q in np.linspace(-1, 1, 9):
                w = W[i] * (.62 - .25 * f)
                z = S[i] + H[i] * (1 - .10 * q * q) - .004 + tongue * (1 - f) ** 3
                v.append((X[i] - .012 * (1 - f) ** 2, q * w, z))
        parts.append(mesh_object("tongue", v, grid_faces(len(rows), 9), [(.42, .93)] * len(v), mt("main")))
        for k in range(laces):
            t = collar + .035 + (lace_end - collar - .075) * k / (laces - 1)
            i = min(N - 1, np.searchsorted(T, t))
            y, z = section(i, reach[i] * .97)
            pth = [(X[i] + .003 * math.sin(q * 2), q * (y + .004), S[i] + H[i] * (1 - .06 * q * q) + .0035 - .004 * abs(q) ** 3) for q in np.linspace(-1, 1, 9)]
            tv, tf = tube(pth, .0027, 6)
            parts.append(mesh_object("lace", tv, tf, [(.5, .5)] * len(tv), mt("lace")))
        i = min(N - 1, np.searchsorted(T, collar + .03))
        zt = S[i] + H[i] + .006
        for sg in (1, -1):
            loop = [(X[i] + .004 * a, sg * (.002 + .021 * math.sin(a)), zt - .006 * (1 - math.cos(a))) for a in np.linspace(0, 2.9, 10)]
            tv, tf = tube(loop, .0024, 6)
            parts.append(mesh_object("bow", tv, tf, [(.5, .5)] * len(tv), mt("lace")))
    ctx = SimpleNamespace(parts=parts, T=T, X=X, W=W, S=S, H=H, N=N, L=L, reach=reach, section=section, collar=collar)
    if extra:
        extra(ctx)
    # sole: one ring per height level
    C = 72
    ang = []
    for i in range(N):
        ang.append((X[i], W[i], S[i], T[i]))
    ring = [(x, w, s, t) for x, w, s, t in ang] + [(x, -w, s, t) for x, w, s, t in ang[::-1]]
    levels = [(0, .0, 0), (.0, .7, 0), (out_frac, 1, 0), (out_frac, 1, 1), (.62, 1.05, 1), (1.0, .75, 1), (1.12, .05, 1)]
    v, f, fm, uv = [], [], [], []
    nR = len(ring)
    for li, (h, fl, _) in enumerate(levels):
        for (x, w, s, t) in ring:
            sg = 1 if w >= 0 else -1
            bump = sculpt * math.sin(t * 26 + li * 1.7) * (1 if li in (3, 4) else 0)
            ex = flare * fl + bump
            wx = sg * (abs(w) + ex) if fl > .2 else sg * abs(w) * .86
            ex0 = flare * fl
            xx = x + ex0 * (max(0, (t - .8) / .2) ** 2 - max(0, (.12 - t) / .12) ** 2) * 1.5
            toe = .010 * max(0, (t - .72) / .28) ** 2 if h < .5 else 0
            z = s * h + toe
            if lug and li <= 1:
                z += 0
            v.append((xx, wx, z))
            uv.append((t, h))
    for li in range(len(levels) - 1):
        for k in range(nR):
            a, b = li * nR + k, li * nR + (k + 1) % nR
            f.append((a, a + nR, b + nR, b))
            fm.append(0 if levels[li + 1][2] == 0 else 1)
    # bottom
    for k in range(N - 1):
        f.append((k, k + 1, nR - 2 - k, nR - 1 - k))
        fm.append(0)
    if sole:
        sole(ctx)
    else:
        parts.append(mesh_object("sole", v, f, uv, mats=[mt("outsole"), mt("sole")], face_mats=fm))
    if lug:
        for k in range(13):
            t = .05 + .9 * k / 12
            i = np.searchsorted(T, t)
            for sg in (1, -1):
                x, w = X[i], W[i] + flare
                b = [(x - .005, sg * w * .55, -.0045), (x + .005, sg * w * .55, -.0045), (x + .005, sg * (w + .001), -.0045), (x - .005, sg * (w + .001), -.0045)]
                bt = [(p[0], p[1], .012) for p in b]
                parts.append(mesh_object("lug", b + bt, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], [(.5, .5)] * 8, mt("outsole"), smooth=False))
    one = join(parts, name + "_one")
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    # a pair, toes slightly apart
    two = one.copy()
    two.data = one.data.copy()
    bpy.context.scene.collection.objects.link(two)
    for o, sg in ((one, 1), (two, -1)):
        o.location = (0, sg * .058, .005 if lug else 0)
        o.rotation_euler = (0, 0, sg * .05)
    pair = join([one, two], name)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    finish(pair, name, low)


def finish(ob, name, low):
    bake_ao(ob, samples=32, dist=.12, floor=.3)
    lo = duplicate_decimated(ob, name + "_low", min(1, low / max(1, len(ob.data.polygons))))
    export(os.path.join(OUT, f"{name}.glb"), [ob, lo])
    print(f"{name}: {len(ob.data.vertices)} verts, low {len(lo.data.polygons)}", flush=True)


def lowtop():
    shoe("lowtop")


def hightop():
    shoe("hightop", top=(.135, .150, .138, .112, .092, .076, .060, .052, .046, .030), collar=.36, laces=7, tongue=.02, open_w=.66)


def runner():
    shoe("runner", sole_h=(.046, .045, .042, .038, .035, .034, .034, .035, .037, .042), flare=.010, sculpt=.0014, out_frac=.22, tongue=.022,
         top=(.080, .086, .078, .068, .074, .070, .056, .048, .042, .026))


def boot():
    shoe("boot", top=(.150, .160, .152, .128, .104, .086, .070, .062, .054, .034), collar=.36, laces=7, lug=1, flare=.007, tongue=.012, open_w=.70,
         sole_h=(.036, .036, .034, .028, .028, .030, .030, .030, .031, .034), width=(.032, .037, .038, .037, .037, .044, .050, .048, .037, .012))


def loafer():
    shoe("loafer", top=(.050, .054, .050, .046, .058, .060, .052, .045, .038, .024), collar=.44, laces=0, apron=True, open_w=.56, flare=.004,
         sole_h=(.026, .026, .025, .012, .010, .010, .010, .010, .010, .012), width=(.028, .032, .033, .032, .032, .038, .043, .040, .030, .009))


# ---------- bags ----------
def pillow(w, h, d, n=22, corner=.18, pinch=.0, taper=0.0, sag=.0):
    """Soft box. Returns verts, faces, uv with the front/back atlas used by the garments."""
    V, F, U = [], [], []
    for side in (-1, 1):
        off = len(V)
        for i in range(n + 1):
            for j in range(n + 1):
                a, b = i / n * 2 - 1, j / n * 2 - 1
                # superellipse mapping rounds the corners
                k = corner
                x = a * math.sqrt(max(0, 1 - k * b * b / 2))
                z = b * math.sqrt(max(0, 1 - k * a * a / 2))
                e = max(0, (1 - abs(a) ** 5) * (1 - abs(b) ** 5)) ** .42
                y = side * d / 2 * e * (1 - pinch * max(0, b) ** 2)
                ww = w / 2 * (1 - taper * b)
                V.append((x * ww, y, z * h / 2 + h / 2 - sag * (1 - a * a) * max(0, b) ** 2 * h))
                u = (a + 1) / 2
                U.append(((u if side < 0 else 1 + (1 - u)) * .5, (b + 1) / 2))
        F += grid_faces(n + 1, n + 1, flip=side < 0, off=off)
    return V, F, U


def handle(w, z0, rise, y, r=.006, n=18, flat=False):
    return tube([(w * math.cos(a), y, z0 + rise * math.sin(a) ** .8) for a in np.linspace(math.pi, 0, n)], r, 8)


def add(parts, vf, mat, uv=(.5, .5)):
    parts.append(mesh_object("p", vf[0], vf[1], [uv] * len(vf[0]), mt(mat)))


def ring(c, R, r, axis="y"):
    p = []
    for a in np.linspace(0, 2 * math.pi, 17)[:-1]:
        q = (R * math.cos(a), 0, R * math.sin(a)) if axis == "y" else (0, R * math.cos(a), R * math.sin(a))
        p.append((c[0] + q[0], c[1] + q[1], c[2] + q[2]))
    return tube(p, r, 6, closed=True)


def tote():
    ps = []
    v, f, u = pillow(.36, .30, .13, corner=.05, pinch=.55, taper=-.05)
    ps.append(mesh_object("b", v, f, u, mt("main")))
    for y in (-.030, .030):
        add(ps, handle(.085, .27, .20, y, .0065), "trim")
        for x in (-.085, .085):
            add(ps, ([(x - .012, y * 1.45, .22), (x + .012, y * 1.45, .22), (x + .012, y * 1.2, .295), (x - .012, y * 1.2, .295)], [(0, 1, 2, 3)] if y < 0 else [(3, 2, 1, 0)]), "trim")
            add(ps, ring((x, y * 1.5, .235), .004, .002), "metal")
    finish(join(ps, "tote"), "tote", 700)


def duffel():
    """Keepall shape: a soft barrel with rolled handles."""
    ps = []
    N, M = 26, 32
    v, u = [], []
    W, H, D = .46, .25, .20
    for i in range(N):
        a = i / (N - 1) * 2 - 1
        k = (1 - abs(a) ** 9) ** .5 if abs(a) < 1 else 0
        k = max(k, .0)
        for j in range(M):
            t = 2 * math.pi * j / M
            cy, cz = math.cos(t), math.sin(t)
            e = .72
            y = math.copysign(abs(cy) ** e, cy) * D / 2 * (.35 + .65 * k)
            z = math.copysign(abs(cz) ** e, cz) * H / 2 * (.55 + .45 * k)
            if cz < 0:
                z *= .96
            z -= .016 * (1 - a * a) * max(0, cz)
            v.append((a * W / 2, y, z + H / 2))
            uu = (a + 1) / 2
            u.append(((uu if y <= 0 else 1 + (1 - uu)) * .5, min(1, max(0, (z + H / 2) / H))))
    f = grid_faces(N, M, wrap=True)
    f.append(tuple(range(M))[::-1])
    f.append(tuple(range((N - 1) * M, N * M)))
    ps.append(atlas_object("b", v, f, W / 2, H, mt("main")))
    for y in (-.062, .062):
        add(ps, handle(.075, .232, .125, y, .0068), "trim")
        for x in (-.075, .075):
            add(ps, tube([(x, y * 1.63, .10), (x, y * 1.61, .17), (x, y * 1.39, .213), (x, y * 1.05, .232)], .0105, 6), "trim")
            add(ps, ring((x, y * 1.04, .238), .011, .0028), "metal")
    for s in (-1, 1):
        add(ps, tube([(s * .225, 0, .02), (s * .237, 0, .12), (s * .215, 0, .215)], .011, 4), "trim")
        add(ps, ring((s * .222, 0, .222), .013, .0028, "x"), "metal")
    add(ps, tube([(x, 0, .243 - .016 * (1 - (x / .23) ** 2)) for x in np.linspace(-.2, .2, 14)], .0045, 6), "metal")
    finish(join(ps, "duffel"), "duffel", 900)


def flapbag():
    ps = []
    v, f, u = pillow(.26, .17, .075, corner=.10)
    ps.append(mesh_object("b", v, f, u, mt("main")))
    # flap follows the front face
    n, k = 20, 12
    v, u = [], []
    for i in range(n + 1):
        a = i / n * 2 - 1
        for j in range(k + 1):
            b = j / k
            z = .176 - b * (.105 + .012 * (1 - abs(a) ** 3))
            e = max(0, 1 - abs(a) ** 6) ** .42
            y = -(.046 * e * min(1, .25 + b * 3)) - .001
            if j == 0:
                y = .012
            v.append((a * .132, y, z))
            u.append(((a + 1) / 4, z / .17 if z < .17 else .99))
    ps.append(mesh_object("fl", v, grid_faces(n + 1, k + 1, flip=False), u, mt("main")))
    rim = [(a * .132, -(.047 * max(0, 1 - abs(a) ** 6) ** .42) - .002, .176 - (.105 + .012 * (1 - abs(a) ** 3))) for a in np.linspace(-.93, .93, 24)]
    add(ps, tube(rim, .0022, 6), "trim")
    # clasp
    add(ps, ([(-.017, -.052, .062), (.017, -.052, .062), (.017, -.052, .088), (-.017, -.052, .088), (-.013, -.056, .066), (.013, -.056, .066), (.013, -.056, .084), (-.013, -.056, .084)],
             [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]), "metal")
    # strap: chain
    P = [(.128 * math.cos(a), .004, .16 + .30 * math.sin(a) ** .75) for a in np.linspace(math.pi, 0, 54)]
    for i in range(0, len(P) - 1):
        c = [(P[i][q] + P[i + 1][q]) / 2 for q in range(3)]
        d = np.array(P[i + 1]) - np.array(P[i])
        L = np.linalg.norm(d)
        d /= L
        up = np.array([0, 1, 0]) if i % 2 else np.cross(d, [0, 1, 0])
        loop = [tuple(np.array(c) + d * math.cos(t) * L * .68 + up * math.sin(t) * .0042) for t in np.linspace(0, 6.283, 11)[:-1]]
        add(ps, tube(loop, .0012, 4, closed=True), "metal")
    finish(join(ps, "flapbag"), "flapbag", 2600)


def backpack():
    ps = []
    v, f, u = pillow(.30, .42, .15, corner=.16, taper=.06)
    ps.append(mesh_object("b", v, f, u, mt("main")))
    v, f, u2 = pillow(.235, .19, .07, n=14, corner=.12)
    v = [(x, y - .062, z + .035) for x, y, z in v]
    # reuse the body's UVs so prints carry over the pocket
    u2 = [((x / .30 + .5) * .5, z / .42) for x, y, z in v]
    ps.append(mesh_object("pk", v, f, u2, mt("main")))
    add(ps, tube([(x, -.104 + .25 * x * x, .205 - .4 * x * x) for x in np.linspace(-.10, .10, 12)], .0028, 6), "metal")
    add(ps, tube([(.140 * math.cos(a) * .93, -.052 + .012 * math.sin(a), .235 + .165 * math.sin(a)) for a in np.linspace(math.pi, 0, 24)], .0030, 6), "metal")
    add(ps, handle(.032, .405, .045, .01, .0055), "trim")
    for s in (-1, 1):
        add(ps, tube([(s * .06, .035, .40), (s * .085, .10, .37), (s * .098, .125, .25), (s * .105, .10, .12), (s * .125, .05, .05)], .010, 6), "trim")
    finish(join(ps, "backpack"), "backpack", 700)


def atlas_object(name, V, F, R, h, mat):
    """Front and back halves each get their own half of the texture. Vertices on the side
    seam are doubled, otherwise one strip of faces would run across the whole picture."""
    V = np.array(V, float)
    tri = np.array([t for f in F for t in ([(f[0], f[i], f[i + 1]) for i in range(1, len(f) - 1)])])
    N = np.zeros_like(V)
    fn = np.cross(V[tri[:, 1]] - V[tri[:, 0]], V[tri[:, 2]] - V[tri[:, 0]])
    for k in range(3):
        np.add.at(N, tri[:, k], fn)
    N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
    ids, nv, nf, uv = {}, [], [], []
    for f in F:
        back = V[list(f), 1].mean() > 0
        g = []
        for i in f:
            if (i, back) not in ids:
                ids[(i, back)] = len(nv)
                nv.append(i)
                u = min(.998, max(.002, (V[i, 0] / R + 1) / 2))
                uv.append(((1 + (1 - u) if back else u) * .5, min(1, max(0, V[i, 2] / h))))
            g.append(ids[(i, back)])
        nf.append(g)
    ob = mesh_object(name, V[nv], nf, uv, mat)
    ob.data.normals_split_custom_set_from_vertices([tuple(N[i]) for i in nv])
    return ob


# ---------- hats ----------
def dome(R=.088, h=.125, n=48, m=16, fx=1.0, ry=1.12, p=2.0, wob=0.0):
    v, u = [], []
    for i in range(m + 1):
        t = i / m
        a = t * math.pi / 2
        r = R * abs(math.cos(a)) ** (2 / p)
        z = h * math.sin(a) ** (2 / p)
        for j in range(n):
            b = 2 * math.pi * j / n
            w = 1 + wob * math.cos(b * 24) * (1 - t)
            x, y = r * math.cos(b) * w, r * math.sin(b) * ry * w
            v.append((x, y, z))
            uu = (x / R + 1) / 2
            u.append(((uu if y <= 0 else 1 + (1 - uu)) * .5, z / h))
    return v, grid_faces(m + 1, n, wrap=True), u


def cap():
    ps = []
    v, f, _ = dome(p=2.35)
    ps.append(atlas_object("d", v, f, .088, .125, mt("main")))
    v, f, _ = dome(R=.0855, h=.1225, p=2.35)
    ps.append(mesh_object("di", v, [q[::-1] for q in f], [(.5, .5)] * len(v), mt("inner")))
    v = []
    n, k = 25, 9
    for lay in (0, 1):
        for i in range(n):
            a = math.pi * (1.0 + .13 + (.74) * i / (n - 1))
            for j in range(k):
                t = j / (k - 1)
                x0, y0 = .088 * math.cos(a), .088 * 1.12 * math.sin(a)
                q = (i / (n - 1) * 2 - 1)
                ext = .075 * (1 - abs(q) ** 3.2)
                x = x0 * (1 + .04 * t)
                y = y0 - ext * t
                z = .013 - .017 * (x / .088) ** 2 - .012 * t * t - lay * .0035
                v.append((x, y, z))
    f = grid_faces(n, k, flip=True) + grid_faces(n, k, flip=False, off=n * k)
    f += [(i * k + k - 1, i * k + k - 1 + n * k, (i + 1) * k + k - 1 + n * k, (i + 1) * k + k - 1) for i in range(n - 1)]
    ps.append(mesh_object("brim", v, f, [(.5, .5)] * len(v), mt("trim")))
    b = [(.0, 0, .1255), ]
    add(ps, dome(R=.0075, h=.005, n=12, m=4)[:2], "trim")
    ps[-1].data.transform(__import__("mathutils").Matrix.Translation((0, 0, .1235)))
    finish(join(ps, "cap"), "cap", 600)


def beanie():
    ps = []
    v, f, _ = dome(R=.084, h=.175, p=2.5, wob=.012, n=96, m=16)
    ps.append(atlas_object("d", v, f, .0945, .175, mt("main")))
    v, uv = [], []
    n = 96
    prof = [(.0835, .002), (.092, .004), (.0945, .014), (.0945, .052), (.092, .062), (.086, .063)]
    for r, z in prof:
        for j in range(n):
            b = 2 * math.pi * j / n
            w = 1 + .016 * math.cos(b * 32)
            x, y = r * w * math.cos(b), r * w * math.sin(b) * 1.12
            v.append((x, y, z))
            uu = (x / .0945 + 1) / 2
            uv.append((min(.999, max(0, (uu if y <= 0 else 1 + (1 - uu)) * .5)), z / .175))
    ps.append(mesh_object("c", v, grid_faces(len(prof), n, wrap=True), uv, mt("trim")))
    finish(join(ps, "beanie"), "beanie", 700)


def bucket():
    ps = []
    prof = [(.150, .0), (.147, .001), (.128, .030), (.108, .052), (.0915, .062), (.088, .066), (.083, .100), (.078, .138), (.073, .145), (.045, .149), (.0, .150)]
    n = 48
    v, u = [], []
    for r, z in prof:
        for j in range(n):
            b = 2 * math.pi * j / n
            x, y = r * math.cos(b), r * math.sin(b) * 1.08
            zz = z + (.007 * math.sin(b * 3 + 1) * max(0, (r - .09) / .06))
            v.append((x, y, zz))
            uu = (x / .150 + 1) / 2
            u.append(((uu if y <= 0 else 1 + (1 - uu)) * .5, max(0, z / .150)))
    ps.append(atlas_object("d", v, grid_faces(len(prof), n, wrap=True), .150, .150, mt("main")))
    ins = [(x * .975, y * .975, z - .003) for x, y, z in v]
    ps.append(mesh_object("i", ins, grid_faces(len(prof), n, wrap=True, flip=True), [(.5, .5)] * len(ins), mt("inner")))
    finish(join(ps, "bucket"), "bucket", 600)


# ---------- hangers ----------
def hook(z=0.0):
    p = [(0, 0, z), (0, 0, z + .035)] + [(.021 * math.cos(a), 0, z + .068 + .021 * math.sin(a)) for a in np.linspace(-1.9, 2.75, 16)]
    return tube(p, .0019, 6)


def hangers():
    objs = []
    ps = []
    # only the part in the neck opening ever shows; longer arms would poke through thin cloth
    arm = [(x, 0, -.006 - .13 * (abs(x) / .205) ** 1.5) for x in np.linspace(-.086, .086, 21)]
    v, f = tube(arm, lambda t: .0075 - .003 * abs(t * 2 - 1), 8)
    add(ps, (v, f), "wood")
    add(ps, hook(-.002), "metal")
    objs.append(join(ps, "hanger"))
    ps = []
    add(ps, tube([(x, 0, .030) for x in np.linspace(-.17, .17, 5)], .0042, 8), "metal")
    add(ps, hook(.032), "metal")
    for s in (-.14, .14):
        for y in (-.011, .011):
            w, h = .017, .030
            c = [(s - w, y - .003, -.014), (s + w, y - .003, -.014), (s + w, y + .003, -.014), (s - w, y + .003, -.014)]
            t = [(x, yy, .024) for x, yy, _ in c]
            add(ps, (c + t, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]), "inner")
    objs.append(join(ps, "cliphanger"))
    for o in objs:
        bake_ao(o, samples=16, dist=.05, floor=.6)
    export(os.path.join(OUT, "hangers.glb"), objs)
    print("hangers", flush=True)


ALL = [lowtop, hightop, runner, boot, loafer, tote, duffel, flapbag, backpack, cap, beanie, bucket, hangers]


def cli(fns, script):
    import subprocess
    from concurrent.futures import ThreadPoolExecutor

    script = os.path.abspath(script)
    if len(sys.argv) > 2 and sys.argv[1] == "--one":
        reset()
        next(f for f in fns if f.__name__ == sys.argv[2])()
        sys.exit()

    def run(n):
        r = subprocess.run([sys.executable, script, "--one", n], capture_output=True, text=True)
        print("".join(l + "\n" for l in r.stdout.splitlines() if l.startswith(n)) if r.returncode == 0 else f"{n} FAILED\n{r.stderr[-1500:]}", end="", flush=True)

    want = [f.__name__ for f in fns if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]]
    with ThreadPoolExecutor(os.cpu_count()) as ex:
        list(ex.map(run, want))


if __name__ == "__main__":
    cli(ALL, __file__)
