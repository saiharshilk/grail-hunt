"""Builds a store from its floor plan and bakes its lighting with Cycles.

  python tools/blender/store.py [--store outlet|rewind|sole|encore] [--size 2048] [--samples 96]
Without --store it builds Second Chances (src/data/layout.json).
World axes here are the game's: x right, y up, z towards the entrance. They are
converted to Blender's z-up when the mesh is made.
"""
import argparse
import json
import math
import os
import random
import sys

import bpy
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from common import *  # noqa
from denoise import denoise_lightmap

ap = argparse.ArgumentParser()
ap.add_argument("--size", type=int, default=1024)
ap.add_argument("--samples", type=int, default=48)
ap.add_argument("--store", default="")
ap.add_argument("--no-bake", action="store_true")
A = ap.parse_args()
MAIN = not A.store
HOME = A.store == "home"
L = json.load(open(os.path.join(HERE, "../../src/data", "layout.json" if MAIN else f"stores/{A.store}.json")))
SUF = "" if MAIN else f"-{A.store}"
T = {"floorBase": "#b9ab93", "wallBase": "#e6dcc6", "ceilingBase": "#f1efe8", "woodBase": "#a9764a", "light": "#fff6e4", "sign": "#7c2f24", "sign2": "#2f4d59",
     "frame": "#3f5d50", "skirt": "#6d5138", "back": "#cdb994", "counter": "#3c6b64", "tub": "#1f5ad0", **L.get("theme", {})}
if not MAIN:
    T["woodBase"] = T["wood"]
OUT = os.path.join(HERE, "../../public/models")
reset()
random.seed(7)
W, D, H = L["room"]["w"], L["room"]["d"], L["room"]["h"]


def srgb(h):
    h = h.lstrip("#")
    return tuple(((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i + 2], 16) > 10 else int(h[i:i + 2], 16) / 255 / 12.92 for i in (0, 2, 4))


def nodemat(name, col, rough=.7, metal=0, vc=False, emit=0):
    m = material(name, srgb(col), rough, metal)
    b = m.node_tree.nodes["Principled BSDF"]
    if vc:
        n = m.node_tree.nodes.new("ShaderNodeVertexColor")
        n.layer_name = "Color"
        m.node_tree.links.new(n.outputs["Color"], b.inputs["Base Color"])
    if emit:
        b.inputs["Emission Color"].default_value = (*srgb(col), 1)
        b.inputs["Emission Strength"].default_value = emit
    return m


M = {
    "vc": nodemat("vc", "#ffffff", vc=True),
    "floor": nodemat("floor", T["floorBase"], .4),
    "wall": nodemat("wall", T["wallBase"]),
    "ceiling": nodemat("ceiling", T["ceilingBase"]),
    "wood": nodemat("wood", T["woodBase"], .5),
    "chrome": nodemat("chrome", "#b9bcc0", .3, 0),
    "sign": nodemat("sign", "#d9cdb4"),
    "light": nodemat("light", T["light"], emit=7),
    "glass": nodemat("glass", "#ffffff"),
    "sky": nodemat("sky", "#bcd8ee", emit=1.0),
}
B = {k: dict(v=[], f=[], uv=[], c=[]) for k in M}
SMOOTH = {k: [] for k in M}


def emit(mat, verts, faces, color="#ffffff", uvs=None, smooth=False):
    b = B[mat]
    o = len(b["v"])
    col = srgb(color)
    b["v"] += [(x, -z, y) for x, y, z in verts]
    b["f"] += [tuple(o + i for i in f) for f in faces]
    b["uv"] += uvs if uvs else [None] * len(verts)
    b["c"] += [col] * len(verts)
    SMOOTH[mat] += [smooth] * len(faces)


def rot(p, c, r):
    a = math.radians(r)
    x, z = p[0], p[2]
    return (c[0] + x * math.cos(a) + z * math.sin(a), c[1] + p[1], c[2] - x * math.sin(a) + z * math.cos(a))


def box(mat, c, s, color="#ffffff", r=0, bevel=.012, tilt=0):
    """Bevelled box centred on c."""
    x, y, z = (q / 2 for q in s)
    b = min(bevel, x * .9, y * .9, z * .9)
    V, idx = [], {}
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                for ax in range(3):
                    p = [sx * (x - b), sy * (y - b), sz * (z - b)]
                    p[ax] = (sx * x, sy * y, sz * z)[ax]
                    idx[(sx, sy, sz, ax)] = len(V)
                    V.append(p)
    F = []

    def quad(a, b_, c_, d, out):
        P = [np.array(V[i]) for i in (a, b_, c_, d)]
        n = np.cross(P[1] - P[0], P[2] - P[0])
        F.append((a, b_, c_, d) if n @ np.array(out) > 0 else (d, c_, b_, a))

    for ax in range(3):
        o1, o2 = [q for q in range(3) if q != ax]
        for s_ in (-1, 1):
            k = []
            for a, b_ in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                t = [0, 0, 0]
                t[ax], t[o1], t[o2] = s_, a, b_
                k.append(idx[(*t, ax)])
            o = [0, 0, 0]
            o[ax] = s_
            quad(*k, o)
    for ax in range(3):  # edges running along ax
        o1, o2 = [q for q in range(3) if q != ax]
        for a in (-1, 1):
            for b_ in (-1, 1):
                t0, t1 = [0] * 3, [0] * 3
                t0[ax], t1[ax] = -1, 1
                t0[o1] = t1[o1] = a
                t0[o2] = t1[o2] = b_
                o = [0] * 3
                o[o1], o[o2] = a, b_
                quad(idx[(*t0, o1)], idx[(*t1, o1)], idx[(*t1, o2)], idx[(*t0, o2)], o)
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                a, b_, c_ = (idx[(sx, sy, sz, q)] for q in range(3))
                n = np.cross(np.array(V[b_]) - V[a], np.array(V[c_]) - V[a])
                F.append((a, b_, c_) if n @ np.array([sx, sy, sz]) > 0 else (c_, b_, a))
    if tilt:
        t = math.radians(tilt)
        V = [(p[0], p[1] * math.cos(t) - p[2] * math.sin(t), p[1] * math.sin(t) + p[2] * math.cos(t)) for p in V]
    emit(mat, [rot(p, c, r) for p in V], F, color)


def lathe(mat, c, prof, color="#ffffff", n=20, r=0):
    V, F = [], []
    for rad, y in prof:
        for k in range(n):
            a = 2 * math.pi * k / n
            V.append((c[0] + rad * math.cos(a), c[1] + y, c[2] + rad * math.sin(a)))
    for i in range(len(prof) - 1):
        for k in range(n):
            a, b = i * n + k, i * n + (k + 1) % n
            F.append((a, a + n, b + n, b))
    if prof[0][0] > .001:
        F.append(tuple(range(n)))
    if prof[-1][0] > .001:
        F.append(tuple(range((len(prof) - 1) * n, len(prof) * n))[::-1])
    emit(mat, V, F, color, smooth=True)


def pipe(mat, pts, r, color="#ffffff", n=8):
    # common.tube works on any axes; faces are flipped by the y-up conversion otherwise
    v, f = tube(pts, r, n)
    emit(mat, v, f, color, smooth=True)


def quad(mat, c, w, h, face, cell=None, color="#ffffff", uv=None):
    """Upright quad. face: angle it looks towards (0 = +z)."""
    P = [(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)]
    if cell is not None:
        cx, cy = cell % 4, cell // 4
        a = w / h
        # cells are 2:1; use the centred part that matches this quad
        uw, vh = (1, min(1, 2 / a)) if a >= 2 else (a / 2, 1)
        u0, u1 = (cx + .5 - uw / 2) / 4, (cx + .5 + uw / 2) / 4
        v1, v0 = 1 - (cy + .5 - vh / 2) / 8, 1 - (cy + .5 + vh / 2) / 8
        uv = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
    emit(mat, [rot(p, c, face) for p in P], [(0, 1, 2, 3)], color, uv or [(0, 0), (1, 0), (1, 1), (0, 1)])


SIGNS = []


def sign(text):
    if text not in SIGNS:
        SIGNS.append(text)
    return SIGNS.index(text)


# ---------- shell ----------
hw, hd = W / 2, D / 2
emit("floor", [(-hw, 0, hd), (hw, 0, hd), (hw, 0, -hd), (-hw, 0, -hd)], [(0, 1, 2, 3)], uvs=[(-hw, -hd), (hw, -hd), (hw, hd), (-hw, hd)])
emit("ceiling", [(-hw, H, hd), (hw, H, hd), (hw, H, -hd), (-hw, H, -hd)], [(3, 2, 1, 0)], uvs=[(-hw, -hd), (hw, -hd), (hw, hd), (-hw, hd)])


def wall(x0, z0, x1, z1, y0=0, y1=H):
    ln = math.hypot(x1 - x0, z1 - z0)
    n = max(1, round(ln / 2.5))
    for i in range(n):
        a, b = i / n, (i + 1) / n
        P = [(x0 + (x1 - x0) * a, y0, z0 + (z1 - z0) * a), (x0 + (x1 - x0) * b, y0, z0 + (z1 - z0) * b),
             (x0 + (x1 - x0) * b, y1, z0 + (z1 - z0) * b), (x0 + (x1 - x0) * a, y1, z0 + (z1 - z0) * a)]
        emit("wall", P, [(0, 1, 2, 3)], uvs=[(ln * a, y0), (ln * b, y0), (ln * b, y1), (ln * a, y1)])


wall(-hw, -hd, hw, -hd)
wall(-hw, hd, -hw, -hd)
wall(hw, -hd, hw, hd)
# front wall with windows and the door
door = L["door"]
dx0, dx1 = door["x"] - door["w"] / 2, door["x"] + door["w"] / 2
wins = [tuple(q) for q in L.get("windows", [(-9.2, -5.6), (-4.6, -.8), (.2, 4.6)])]
edge = hw
for a, b in [(dx0, dx1)] + wins[::-1]:
    wall(edge, hd, b, hd)
    wall(b, hd, a, hd, 2.75, H)
    if (a, b) != (dx0, dx1):
        wall(b, hd, a, hd, 0, .75)
    edge = a
wall(edge, hd, -hw, hd)
FR = T["frame"]
for a, b in wins:
    cx, w = (a + b) / 2, b - a
    for y in (.78, 2.72):
        box("vc", (cx, y, hd - .03), (w + .1, .08, .14), FR)
    for x in (a, cx, b):
        box("vc", (x, 1.75, hd - .03), (.07, 1.95, .12), FR)
    box("vc", (cx, .72, hd - .16), (w + .16, .05, .34), "#d9c7a4")
    quad("glass", (cx, 1.75, hd - .02), w, 1.95, 180)
if HOME:
    box("wood", (door["x"], 1.33, hd - .05), (door["w"], 2.66, .07), bevel=.01)
    for y_, h_ in ((.75, 1.0), (1.95, 1.0)):
        for s in (-1, 1):
            box("wood", (door["x"] + s * door["w"] * .23, y_, hd - .09), (door["w"] * .36, h_, .02), bevel=.008)
    lathe("vc", (door["x"] - door["w"] * .4, 1.28, hd - .14), [(.0, 0), (.03, .01), (.036, .035), (.03, .06), (.0, .07)], "#c9a45a", 16)
for x in (dx0, dx1) if HOME else (dx0, door["x"], dx1):
    box("vc", (x, 1.38, hd - .04), (.09, 2.75, .13), FR)
for y in (.06, 2.70):
    box("vc", (door["x"], y, hd - .04), (door["w"], .12, .11), FR)
for s in () if HOME else (-1, 1):
    quad("glass", (door["x"] + s * door["w"] / 4, 1.4, hd - .03), door["w"] / 2, 2.6, 180)
    pipe("chrome", [(door["x"] + s * .12, .85, hd - .10), (door["x"] + s * .12, .85, hd - .15), (door["x"] + s * .12, 1.35, hd - .15), (door["x"] + s * .12, 1.35, hd - .10)], .014)
if not HOME:
    quad("sign", (door["x"], 2.98, hd - .02), 1.5, .36, 180, sign("EXIT"))
quad("sky", (0, 2.6, hd + 5), 40, 9, 180)
# skirting and picture rail
for (c, s) in [((0, .06, -hd + .015), (W, .12, .03)), ((-hw + .015, .06, 0), (.03, .12, D)), ((hw - .015, .06, 0), (.03, .12, D))]:
    box("vc", c, s, T["skirt"], bevel=.006)

# ---------- ceiling lights ----------
spread = lambda w, n: [(-.5 + (i + .5) / n) * w for i in range(n)]
LIGHTS = [(x, z) for x in (-7, -2.4, 2.4, 7) for z in (-5.4, -1.1, 3.4)] if MAIN else [(x, z) for x in spread(W - 1, round(W / 4.6)) for z in spread(D - 1, round(D / 4.4))]
for x, z in LIGHTS:
    if HOME:
        lathe("vc", (x, H - .07, z), [(.0, .012), (.30, .012), (.33, .03), (.33, .07)], "#efe9dc", 32)
        lathe("light", (x, H - .066, z), [(.0, .0), (.28, .0), (.29, .008)], n=32)
        continue
    box("vc", (x, H - .03, z), (1.42, .07, .46), "#d8d5cc", bevel=.01)
    emit("light", [(x - .66, H - .068, z + .18), (x + .66, H - .068, z + .18), (x + .66, H - .068, z - .18), (x - .66, H - .068, z - .18)], [(3, 2, 1, 0)])
for x in (-4.7, 0, 4.7) if T.get("ceiling", "open") != "plain" else ():
    pipe("vc", [(x, H - .28, -hd + .2), (x, H - .28, hd - .2)], .10, "#c9c4b8", 12)

# ---------- racks ----------
RY = L["railY"]
proxies = []
for r in L["racks"]:
    x, z, n = r["x"], r["z"], r["len"] / 2
    pipe("chrome", [(x - n, RY, z), (x + n, RY, z)], .015, n=10)
    for s in (-1, 1):
        px = x + s * n
        pipe("chrome", [(px, .05, z), (px, RY + .015, z)], .017, n=10)
        pipe("chrome", [(px, .06, z - .27), (px, .06, z + .27)], .016, n=8)
        for q in (-.27, .27):
            lathe("vc", (px, 0, z + q), [(.02, 0), (.03, .01), (.03, .045), (.012, .055)], "#2b2b2b", 10)
    pipe("chrome", [(x - n, .16, z), (x + n, .16, z)], .010, n=8)
    # topper sign on two stalks
    for s in (-1, 1):
        pipe("chrome", [(x + s * .35, RY, z), (x + s * .35, RY + .22, z)], .006, n=6)
    box("vc", (x, RY + .33, z), (1.12, .30, .03), T["sign"], bevel=.008)
    for f in (0, 180):
        quad("sign", (x, RY + .33, z + (.0165 if f == 0 else -.0165)), 1.06, .25, f, sign(r["sign"]))
    proxies.append(((x, 1.12, z), (r["len"] - .35, .72, .46)))

# ---------- bins: big blue tubs on casters ----------
def tub(c, w, d, h, color):
    n = 7
    def ring(k, y, r):
        hw_, hd_ = w / 2 * k - r, d / 2 - (w / 2 - w / 2 * k) - r
        out = []
        for q, (sx, sz) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)]):
            for i in range(n):
                a = math.pi / 2 * (q + i / (n - 1))
                out.append((c[0] + sx * hw_ + r * math.cos(a), c[1] + y, c[2] + sz * hd_ + r * math.sin(a)))
        return out
    prof = [(.90, .13, .10), (.985, h - .05, .13), (.985, h - .045, .13), (1.03, h - .05, .15), (1.035, h - .012, .15), (1.02, h, .145),
            (.965, h, .12), (.955, h - .012, .12), (.93, h - .06, .115), (.86, .20, .09), (.80, .18, .07)]
    V, F = [], []
    for q in prof:
        V += ring(*q)
    m_ = 4 * n
    for i in range(len(prof) - 1):
        for k in range(m_):
            a, b_ = i * m_ + k, i * m_ + (k + 1) % m_
            F.append((a, a + m_, b_ + m_, b_))
    F.append(tuple(range((len(prof) - 1) * m_, len(prof) * m_))[::-1])
    F.append(tuple(range(m_)))
    emit("vc", V, F, color, smooth=True)


for b in L["bins"]:
    x, z, w, d, h = b["x"], b["z"], b["w"], b["d"], b["h"]
    tub((x, 0, z), w, d, h, T["tub"])
    for i in range(5):  # moulded ribs
        for s in (-1, 1):
            box("vc", (x + (i - 2) * w * .19, .40, z + s * (d / 2 - .035)), (.035, .44, .03), "#1c50bb", bevel=.01)
    for sx in (-1, 1):
        for sz in (-1, 1):
            lathe("vc", (x + sx * w * .36, 0, z + sz * d * .32), [(.03, 0), (.045, .015), (.045, .075), (.03, .09), (.02, .14)], "#26282c", 10)
    for s in (-1, 1):
        box("vc", (x, .43, z + s * (d / 2 + .008)), (.66, .35, .02), "#7c2f24", bevel=.006)
        quad("sign", (x, .43, z + s * (d / 2 + .019)), .62, .31, 0 if s > 0 else 180, sign(b["sign"]))
    # painted bay on the floor
    for s in (-1, 1):
        box("vc", (x + s * (w / 2 + .13), .003, z), (.05, .006, d + .36), "#e0a92e", bevel=.001)
        box("vc", (x, .003, z + s * (d / 2 + .16)), (w + .31, .006, .05), "#e0a92e", bevel=.001)
    proxies.append(((x, .45, z), (w - .26, .5, d - .26)))

# ---------- shelves ----------
for s in L["shelves"]:
    c, r, w, d = (s["x"], 0, s["z"]), s["rot"], s["w"], s["d"]
    top = s["top"]
    for q in (-1, 1):
        p = rot((q * (w / 2 + .02), top / 2, 0), c, r)
        box("wood", p, (.04, top, d), r=r, bevel=.006)
    box("vc", rot((0, top / 2, -d / 2 + .012), c, r), (w, top, .02), T["back"], r=r, bevel=.004)
    for y in s["levels"] + [top]:
        box("wood", rot((0, y - .015, 0), c, r), (w, .03, d), r=r, bevel=.006)
    box("wood", rot((0, .05, .01), c, r), (w, .1, d - .04), r=r, bevel=.006)
    box("vc", rot((0, top + .22, .10), c, r), (1.3, .34, .035), T["sign2"], r=r, bevel=.008)
    quad("sign", rot((0, top + .22, .119), c, r), 1.22, .29, r, sign(s["sign"]))

# ---------- designer case ----------
c = L["case"]
if c:
    o, r = (c["x"], 0, c["z"]), c["rot"]
    w, d = c["w"], c["d"]
    box("wood", rot((0, .22, 0), o, r), (w, .44, d), r=r)
    box("vc", rot((0, .447, 0), o, r), (w - .06, .015, d - .06), "#23262b", r=r, bevel=.004)
    for a in (-1, 1):
        for b in (-1, 1):
            pipe("chrome", [rot((a * (w / 2 - .015), .44, b * (d / 2 - .015)), o, r), rot((a * (w / 2 - .015), 1.95, b * (d / 2 - .015)), o, r)], .012, n=8)
    box("wood", rot((0, 1.98, 0), o, r), (w, .07, d), r=r)
    quad("glass", rot((0, 1.2, d / 2 - .012), o, r), w - .04, 1.5, r)
    quad("glass", rot((0, 1.2, d / 2 - .014), o, r), w - .04, 1.5, r + 180)
    pipe("chrome", [rot((-w / 2 + .03, 1.80, -.02), o, r), rot((w / 2 - .03, 1.80, -.02), o, r)], .010, n=8)
    box("vc", rot((0, 2.22, .05), o, r), (1.6, .36, .04), "#1d1d20", r=r, bevel=.008)
    quad("sign", rot((0, 2.22, .072), o, r), 1.5, .31, r, sign(c["sign"]))

# ---------- checkout ----------
k = L["counter"]
x, z, w, d = k["x"], k["z"], k["w"], k["d"]
if HOME:
    # a desk by the window: laptop, tape gun and the boxes that still have to be sorted
    box("wood", (x, .74, z), (w, .05, d), bevel=.01)
    for q in (-1, 1):
        box("wood", (x + q * (w / 2 - .22), .36, z), (.40, .71, d - .08), bevel=.01)
        for y_ in (.18, .42, .62):
            box("vc", (x + q * (w / 2 - .22), y_, z - d / 2 + .03), (.34, .18, .02), "#a9764a", bevel=.006)
            box("chrome", (x + q * (w / 2 - .22), y_, z - d / 2 + .012), (.10, .012, .012), bevel=.002)
    box("vc", (x, .775, z + .02), (.36, .018, .25), "#b9bcc0", bevel=.004)
    box("vc", (x, .785, z - .01), (.31, .004, .13), "#2b2d31", bevel=.001)
    box("vc", (x, .895, z + .175), (.36, .24, .014), "#b9bcc0", bevel=.004, tilt=-14)
    box("vc", (x, .897, z + .165), (.33, .205, .008), "#dff0ee", bevel=.002, tilt=-14)
    for q, (bx, bz, bw, bh, r_) in enumerate([(-.78, .02, .46, .30, 6), (.80, .04, .50, .24, -5), (.78, .02, .36, .20, 9)]):
        by = .765 + bh / 2 + (.24 if q == 2 else 0)
        box("vc", (x + bx, by, z + bz), (bw, bh, .38), "#bd9361", r=r_, bevel=.006)
        box("vc", (x + bx, by + bh / 2 - .002, z + bz), (.06, .008, .385), "#dcc79a", r=r_, bevel=.001)
    for q in range(3):
        box("vc", (x - w / 2 - .42, .17 + q * .33, z + .1), (.5 - q * .04, .32, .42), "#b98c58", r=(-6, 5, -3)[q], bevel=.008)
    lathe("vc", (x - .34, .765, z - .16), [(.04, 0), (.045, .01), (.045, .09), (.038, .09), (.036, .02), (.0, .015)], "#3f6f73", 18)
else:
    box("vc", (x, .47, z), (w, .94, d), T["counter"], bevel=.02)
    box("wood", (x, .965, z), (w + .12, .05, d + .12), bevel=.012)
    for i in range(6):
        box("wood", (x - w / 2 + .3 + i * (w - .6) / 5, .48, z - d / 2 - .008), (.30, .72, .02), bevel=.006)
        box("wood", (x - w / 2 + .3 + i * (w - .6) / 5, .48, z + d / 2 + .008), (.30, .72, .02), bevel=.006)
    box("vc", (x + .55, 1.03, z + .05), (.42, .09, .40), "#33363b")
    box("vc", (x + .55, 1.17, z + .13), (.38, .20, .24), "#44484e", bevel=.02)
    box("vc", (x + .55, 1.38, z + .16), (.34, .22, .03), "#1f2226", tilt=-12)
    box("vc", (x + .55, 1.10, z - .13), (.34, .04, .10), "#8d9299", bevel=.004)
    box("vc", (x + .02, 1.02, z - .05), (.10, .06, .17), "#23262b")
    lathe("vc", (x - .55, .99, z - .1), [(.055, 0), (.06, .02), (.06, .14), (.045, .15), (.045, .17), (.05, .18), (.0, .19)], "#c9d8d2")
    quad("sign", (x - .55, 1.07, z - .165), .10, .07, 180, sign("TIPS :)"))
    box("vc", (x - 1.15, 1.01, z), (.36, .05, .28), "#a93f2d")
    box("vc", (x - 1.13, 1.055, z + .01), (.32, .04, .25), "#d8a13b", r=8)
    box("vc", (x - 1.16, 1.09, z - .01), (.30, .035, .24), "#3e6d8f", r=-6)
    box("vc", (x, 2.52, z + .1), (2.2, .46, .05), T["sign"], bevel=.012)
    for f in (0, 180):
        quad("sign", (x, 2.52, z + .1 + (.027 if f == 0 else -.027)), 2.1, .40, f, sign("CHECKOUT"))
    for s in (-1, 1):
        pipe("chrome", [(x + s * .9, 2.75, z + .1), (x + s * .9, H, z + .1)], .006, n=6)


# ---------- left wall: housewares ----------
PAL = ["#b6452c", "#d89a3a", "#3f6f73", "#7a8f4a", "#c7b299", "#8a4f6d", "#e4dccb", "#35516e", "#d8765a", "#5b4636", "#9fb7b0"]


def book_row(o, r, x0, x1):
    x = x0
    while x < x1:
        t = random.uniform(.018, .045)
        h = random.uniform(.17, .25)
        dd = random.uniform(.13, .17)
        box("vc", rot((x + t / 2, h / 2, .02), o, r), (t * .94, h, dd), random.choice(PAL), r=r, bevel=.003)
        x += t


def vase(p):
    k = random.choice([
        [(.03, 0), (.05, .03), (.06, .09), (.035, .16), (.022, .19), (.032, .22)],
        [(.045, 0), (.05, .01), (.05, .09), (.044, .095)],
        [(.05, 0), (.08, .05), (.085, .09), (.05, .15), (.05, .17)],
        [(.02, 0), (.045, .01), (.02, .03), (.015, .09), (.04, .13), (.045, .19)]])
    lathe("vc", p, k, random.choice(PAL), 16)


def lamp(p):
    lathe("vc", p, [(.06, 0), (.06, .015), (.02, .03), (.045, .10), (.045, .14), (.012, .19), (.012, .24)], random.choice(PAL), 14)
    lathe("vc", (p[0], p[1] + .22, p[2]), [(.125, 0), (.075, .17), (.073, .17), (.122, .0)], "#e9d6ad", 18)


def tv(o, r, x, s=1.0):
    box("vc", rot((x, .17 * s, 0), o, r), (.42 * s, .34 * s, .30), "#4d4038", r=r, bevel=.02)
    box("vc", rot((x - .04 * s, .18 * s, .152), o, r), (.29 * s, .25 * s, .012), "#1c2526", r=r, bevel=.005)
    for q in (.06, -.02):
        box("vc", rot((x + .16 * s, .18 * s + q, .155), o, r), (.035, .035, .015), "#a59a86", r=r, bevel=.005)


def boombox(o, r, x):
    box("vc", rot((x, .11, 0), o, r), (.46, .20, .13), "#9aa0a6", r=r, bevel=.015)
    for q in (-.15, .15):
        p = rot((x + q, .11, .066), o, r)
        box("vc", p, (.13, .13, .012), "#202226", r=r, bevel=.03)
    box("vc", rot((x, .12, .068), o, r), (.12, .09, .01), "#30343a", r=r, bevel=.004)


if MAIN:
    for zc in (-1.6, 1.4):
        o, r, w, d, top = (-hw + .26, 0, zc), 90, 2.6, .42, 1.95
        for q in (-1, 1):
            box("wood", rot((q * (w / 2 + .02), top / 2, 0), o, r), (.04, top, d), r=r, bevel=.006)
        box("vc", rot((0, top / 2, -d / 2 + .012), o, r), (w, top, .02), T["back"], r=r, bevel=.004)
        for li, y in enumerate((.15, .60, 1.05, 1.50, top)):
            box("wood", rot((0, y - .015, 0), o, r), (w, .03, d), r=r, bevel=.006)
            so = rot((0, y, 0), o, r)
            if li == 4:
                continue
            kind = (li + (1 if zc > 0 else 0)) % 4
            if kind == 0:
                tv(so, r, -.85)
                boombox(so, r, -.25)
                tv(so, r, .42, .8)
                boombox(so, r, .98)
            elif kind == 1:
                book_row(so, r, -1.25, .35)
                for q in range(4):
                    vase(rot((.55 + q * .18, 0, random.uniform(-.06, .06)), so, r))
            elif kind == 2:
                for q in range(9):
                    vase(rot((-1.15 + q * .28, 0, random.uniform(-.08, .08)), so, r))
            else:
                lamp(rot((-1.0, 0, 0), so, r))
                book_row(so, r, -.75, .1)
                lamp(rot((.4, 0, 0), so, r))
                vase(rot((.72, 0, 0), so, r))
                lamp(rot((1.05, 0, 0), so, r))
        box("vc", rot((0, top + .22, .10), o, r), (1.3, .34, .035), "#2f4d59", r=r, bevel=.008)
        quad("sign", rot((0, top + .22, .119), o, r), 1.22, .29, r, sign("HOUSEWARES" if zc < 0 else "BOOKS & MEDIA"))

    # fitting rooms, back left
    for i in range(2):
        z0 = -6.6 + i * 1.35
        box("vc", (-9.1, 1.15, z0 - .66), (1.7, 2.3, .06), "#d7c39a", bevel=.01)
        pipe("chrome", [(-8.25, 2.15, z0 - .62), (-8.25, 2.15, z0 + .66)], .014)
        V, F = [], []
        n = 40
        span = 1.15 if i == 0 else .62
        for a in range(n + 1):
            t = a / n
            for y in (.10, 2.13):
                V.append((-8.25 + .045 * math.sin(t * 46) * (1.15 if y < 1 else .8), y, z0 - .60 + span * t))
        F = [(a * 2, a * 2 + 1, a * 2 + 3, a * 2 + 2) for a in range(n)]
        emit("vc", V, F + [q[::-1] for q in []], "#8d3b2f", smooth=True)
    box("vc", (-9.1, 1.15, -6.6 + 2 * 1.35 - .66), (1.7, 2.3, .06), "#d7c39a", bevel=.01)
    quad("sign", (-8.21, 2.42, -5.95), 1.5, .30, 90, sign("FITTING ROOMS"))

if MAIN:
    # mirror
    box("wood", (7.35, 1.1, -hd + .05), (.95, 1.9, .06), bevel=.015)
    box("chrome", (7.35, 1.1, -hd + .085), (.80, 1.74, .01), bevel=.003)

    # posters and wall signs
    for i, (px, py, pz, pw, ph, f) in enumerate([(8.5, 1.95, -hd + .012, .8, 1.1, 0), (-hw + .012, 2.55, 3.7, 1.7, .85, 90), (hw - .012, 2.2, 3.4, .8, 1.1, -90), (hw - .012, 2.2, 4.5, .8, 1.1, -90), (hw - .012, 2.0, 5.9, 1.0, .5, -90)]):
        quad("sign", (px, py, pz), pw, ph, f, sign(f"POSTER{i}"))
    quad("sign", (-0.6, 2.95, -hd + .012), 3.4, .62, 0, sign("ALL SALES FINAL"))

    # front of house: rug, plants, baskets
    box("vc", (door["x"], .008, 6.3), (1.9, .016, 1.3), "#5a3d3a", bevel=.004)
    box("vc", (door["x"], .012, 6.3), (1.7, .016, 1.1), "#8b6a4f", bevel=.004)

def plant(x, z, s=1.0):
    lathe("vc", (x, 0, z), [(.13 * s, 0), (.17 * s, .26 * s), (.18 * s, .30 * s), (.15 * s, .30 * s), (.14 * s, .26 * s)], "#b5623e", 18)
    for i in range(16):
        a, le = i * 2.4, s * (.45 + .3 * ((i * 7) % 5) / 5)
        up = .5 + .5 * ((i * 3) % 4) / 4
        P = [(x + math.cos(a) * le * t * (1.15 - up * .5), .26 * s + s * (up * 1.1 * t - .55 * t * t), z + math.sin(a) * le * t * (1.15 - up * .5)) for t in np.linspace(0, 1, 7)]
        V, F = [], []
        for q, p in enumerate(P):
            wd = .045 * s * math.sin(math.pi * min(1, q / 6 * .92 + .08))
            V += [(p[0] - math.sin(a) * wd, p[1], p[2] + math.cos(a) * wd), (p[0], p[1] - .012 * s, p[2]), (p[0] + math.sin(a) * wd, p[1], p[2] - math.cos(a) * wd)]
        for q in range(6):
            b = q * 3
            F += [(b, b + 3, b + 4, b + 1), (b + 1, b + 4, b + 5, b + 2)]
        emit("vc", V, F, random.choice(["#4e7a3c", "#5f8d46", "#3e6a37"]), smooth=True)


if MAIN:
    plant(8.9, 6.7, 1.15)
    plant(4.95, 6.9, .8)
    plant(9.3, -6.8, 1.1)
    for i in range(6):
        box("vc", (4.95, .10 + i * .055, 5.9), (.44, .05, .32), "#a13a2c", bevel=.012)

# ---------- what makes the other stores themselves ----------
def poster(cell, x, y, z, w, h, f):
    a = math.radians(f)
    box("vc", (x - .004 * math.sin(a), y, z - .004 * math.cos(a)), (w + .06, h + .06, .02), "#2a2420", r=f, bevel=.004)
    quad("sign", (x + .009 * math.sin(a), y, z + .009 * math.cos(a)), w, h, f, sign(cell))


def name(x, y, z, w, h, f):
    box("vc", (x, y, z + .02), (w + .1, h + .1, .05), T["frame"], r=f, bevel=.012)
    quad("sign", (x, y, z + .047), w, h, f, sign("ALL SALES FINAL"))


def rug(x, z, w, d, a, b):
    box("vc", (x, .008, z), (w, .016, d), a, bevel=.004)
    box("vc", (x, .012, z), (w - .22, .016, d - .22), b, bevel=.004)
    box("vc", (x, .014, z), (w - .5, .016, d - .5), a, bevel=.004)


def pallet(x, z, n):
    for k in (-.32, 0, .32):
        box("vc", (x + k, .05, z), (.09, .1, .9), "#a98457", bevel=.004)
    for k in range(5):
        box("vc", (x, .11, z - .38 + k * .19), (.95, .02, .12), "#b8925e", bevel=.003)
    for k in range(n):
        s_ = .86 - k * .05
        box("vc", (x + random.uniform(-.03, .03), .30 + k * .37, z + random.uniform(-.03, .03)), (s_, .36, s_ * .9), random.choice(["#b98c58", "#c39a68", "#ad8150"]), r=random.uniform(-7, 7), bevel=.008)
        box("vc", (x, .30 + k * .37, z), (s_ + .012, .05, .06), "#d9c79a", bevel=.002)


def cage(x, z):
    for a in (-.38, .38):
        for b in (-.32, .32):
            pipe("chrome", [(x + a, .1, z + b), (x + a, 1.6, z + b)], .014, n=6)
            lathe("vc", (x + a, 0, z + b), [(.02, 0), (.05, .02), (.05, .08), (.02, .1)], "#26282c", 10)
    for y in (.14, .6, 1.1, 1.58):
        pipe("chrome", [(x - .38, y, z - .32), (x + .38, y, z - .32), (x + .38, y, z + .32), (x - .38, y, z + .32), (x - .38, y, z - .32)], .009, n=6)
    for k in range(7):
        box("vc", (x + random.uniform(-.1, .1), .26 + k * .16, z + random.uniform(-.06, .06)), (.6, .15, .5), random.choice(PAL), r=random.uniform(-14, 14), bevel=.05)


def crates(x, z):
    for k in (-1, 0, 1):
        o = (x + k * .92, 0, z)
        box("wood", (o[0], .38, z), (.86, .76, .62), bevel=.01)
        box("vc", (o[0], .765, z), (.78, .02, .54), "#2a1c14", bevel=.004)
        for q in range(30):
            box("vc", (o[0] - .36 + q * .025, .83 + random.uniform(-.02, .02), z), (.012, .28, .46), random.choice(PAL), bevel=.001, tilt=0)


def arcade(x, z):
    box("vc", (x, .55, z), (.68, 1.1, .7), "#2a1c4a", bevel=.03)
    box("vc", (x, 1.45, z - .08 * (1 if z < 0 else -1)), (.68, .75, .5), "#2a1c4a", bevel=.03)
    f = 1 if z < 0 else -1
    box("vc", (x, 1.42, z + f * .18), (.54, .44, .03), "#101418", bevel=.01)
    box("vc", (x, 1.42, z + f * .197), (.44, .34, .01), "#3fd0c0", bevel=.002)
    box("vc", (x, 1.72, z + f * .19), (.6, .16, .03), "#ffb52a", bevel=.01)
    box("vc", (x, 1.08, z + f * .24), (.62, .06, .28), "#d8305a", bevel=.01)
    for k in (-.14, .02, .14):
        lathe("vc", (x + k, 1.11, z + f * .24), [(.02, 0), (.02, .02), (.0, .024)], "#f2e14a", 10)


def boxes(x, z):
    for a, b, n in ((-.36, 0, 6), (0, .04, 8), (.36, -.03, 5)):
        for k in range(n):
            col = random.choice(["#d8501e", "#17181a", "#c9b48e", "#b5202c", "#e9e8e4", "#1f4fa0"])
            box("vc", (x + a, .065 + k * .13, z + b), (.34, .115, .22), col, r=random.uniform(-5, 5), bevel=.004)
            box("vc", (x + a, .118 + k * .13, z + b), (.35, .025, .23), col, r=random.uniform(-3, 3), bevel=.004)


def bench(x, z, r, col):
    box("vc", (x, .40, z), (1.6, .12, .46), col, r=r, bevel=.04)
    for q in (-.62, .62):
        p = rot((q, .17, 0), (x, 0, z), r)
        box("chrome", p, (.05, .34, .40), r=r, bevel=.004)


def pouf(x, z, rad, col):
    lathe("vc", (x, 0, z), [(rad * .9, .02), (rad, .06), (rad, .34), (rad * .93, .40), (rad * .5, .43), (.03, .42)], col, 28)
    lathe("vc", (x, 0, z), [(rad * .92, 0), (rad * .92, .03)], "#c9a45a", 28)


def form(x, z):
    """Dress form on a brass stand."""
    lathe("vc", (x, 0, z), [(.16, 0), (.16, .02), (.02, .03), (.016, .8)], "#c9a45a", 18)
    lathe("vc", (x, .78, z), [(.13, 0), (.165, .06), (.15, .2), (.115, .32), (.15, .47), (.165, .56), (.12, .66), (.05, .70), (.045, .78), (.05, .79), (.0, .82)], "#e9dcc4", 22)


def bulbs(x, z):
    for k in range(5):
        px = x - 1.4 + k * .7
        pipe("vc", [(px, H, z), (px, H - .55 - .12 * (k % 2), z)], .004, "#1d1510", 5)
        lathe("vc", (px, H - .69 - .12 * (k % 2), z), [(.0, 0), (.04, .03), (.045, .07), (.02, .12), (.018, .15)], "#ffd890", 12)


def globe(x, z):
    pipe("vc", [(x, H, z), (x, H - .85, z)], .006, "#c9a45a", 6)
    lathe("vc", (x, H - .9, z), [(.05, 0), (.05, .05), (.01, .06)], "#c9a45a", 14)
    lathe("vc", (x, H - 1.2, z), [(.0, 0), (.09, .03), (.15, .10), (.165, .165), (.14, .24), (.07, .30), (.04, .31)], "#fff3dc", 20)


def strip(x, z, ln):
    box("vc", (x, H - .32, z), (ln, .05, .07), "#17181a", bevel=.004)
    emit("light", [(x - ln / 2, H - .347, z + .025), (x + ln / 2, H - .347, z + .025), (x + ln / 2, H - .347, z - .025), (x - ln / 2, H - .347, z - .025)], [(3, 2, 1, 0)])


def column(x, z):
    box("vc", (x, H / 2, z), (.26, H, .26), "#c9cccb", bevel=.02)
    box("vc", (x, .6, z), (.28, 1.2, .28), "#f0b52a", bevel=.02)
    for k in range(4):
        box("vc", (x, .18 + k * .3, z), (.284, .12, .284), "#26282c", bevel=.02)


def mirror(x, z, f):
    a = math.radians(f)
    box("vc", (x + .02 * math.sin(a), 1.2, z + .02 * math.cos(a)), (1.1, 2.1, .06), "#c9a45a", r=f, bevel=.02)
    box("chrome", (x + .055 * math.sin(a), 1.2, z + .055 * math.cos(a)), (.96, 1.96, .01), r=f, bevel=.003)


def baskets(x, z):
    for i in range(7):
        box("vc", (x, .10 + i * .055, z), (.44, .05, .32), "#1c50bb", bevel=.012)


def piano(x, z):
    """Upright, back against the right wall."""
    box("vc", (x + .28, .62, z), (.34, 1.24, 1.5), "#4a2c1a", bevel=.02)
    box("vc", (x + .28, 1.255, z), (.40, .04, 1.56), "#3a2012", bevel=.01)
    box("vc", (x + .0, .68, z), (.34, .10, 1.46), "#4a2c1a", bevel=.015)
    box("vc", (x - .02, .735, z), (.20, .015, 1.26), "#f3eee0", bevel=.002)
    for k in range(25):
        if k % 7 not in (2, 6):
            box("vc", (x + .03, .75, z - .60 + k * .05), (.11, .02, .022), "#1b1614", bevel=.002)
    for q in (-.66, .66):
        box("vc", (x - .10, .32, z + q), (.07, .64, .07), "#3a2012", bevel=.01)
    box("vc", (x - .52, .46, z), (.34, .08, .74), "#6b2a26", bevel=.02)
    for a in (-.12, .12):
        for b in (-.3, .3):
            box("vc", (x - .52 + a, .21, z + b), (.04, .42, .04), "#3a2012", bevel=.004)


def chairs(x, z):
    """Folding chairs leaning in a stack."""
    for k in range(7):
        px = x - .3 + k * .085
        box("vc", (px, .62, z), (.022, .34, .44), "#7c8a72", bevel=.006)
        box("vc", (px + .02, .28, z), (.022, .36, .42), "#7c8a72", bevel=.006)
        for q in (-.2, .2):
            pipe("chrome", [(px - .05, 0, z + q), (px + .05, .84, z + q)], .009, n=6)


def urn(x, z):
    """Coffee and cookies on a folding table."""
    box("vc", (x, .72, z), (1.0, .04, .62), "#efe8d4", bevel=.008)
    box("vc", (x, .56, z + .30), (1.0, .30, .01), "#efe8d4", bevel=.002)
    for a in (-.42, .42):
        pipe("chrome", [(x + a, 0, z - .22), (x + a, .72, z - .22)], .013, n=6)
        pipe("chrome", [(x + a, 0, z + .22), (x + a, .72, z + .22)], .013, n=6)
    lathe("vc", (x - .24, .74, z), [(.13, 0), (.14, .03), (.14, .34), (.12, .38), (.03, .41), (.03, .45), (0, .46)], "#b9bcc0", 20)
    for k in range(4):
        lathe("vc", (x + .06 + (k % 2) * .1, .74, z - .1 + (k // 2) * .12), [(.03, 0), (.038, .09), (.034, .09), (.028, .01)], "#f6f1e4", 12)
    lathe("vc", (x + .33, .74, z + .02), [(.13, 0), (.15, .02), (.0, .021)], "#d8dfe4", 18)
    for k in range(7):
        a = k * .9
        lathe("vc", (x + .33 + .07 * math.cos(a), .762, z + .02 + .07 * math.sin(a)), [(.035, 0), (.03, .014), (0, .016)], "#a8703c", 10)


def bunting(x0, x1, z):
    n = 26
    for k in range(n):
        a, b = x0 + (x1 - x0) * k / n, x0 + (x1 - x0) * (k + 1) / n
        sag = lambda q: H - .16 - .34 * (1 - (2 * ((q - x0) / (x1 - x0) * 2 % 1) - 1) ** 2)
        c_ = ["#b5452f", "#e0a13a", "#3c6b64", "#f3ead2"][k % 4]
        P = [(a + .03, sag(a), z), (b - .03, sag(b), z), ((a + b) / 2, sag((a + b) / 2) - .24, z)]
        # two faces a little apart: sharing the same spot they would shade each other black
        emit("vc", [(p[0], p[1], p[2] + .006) for p in P] + [(p[0], p[1], p[2] - .006) for p in P], [(1, 0, 2), (3, 4, 5)], c_)


def tent(x, z):
    w, d, h = 1.15, .95, 1.35
    P = [(x - w, .02, z - d), (x + w, .02, z - d), (x + w, .02, z + d), (x - w, .02, z + d), (x - .1, h, z), (x + .1, h, z)]
    for a, b, c, col in ((0, 1, None, "#e08a2a"), (3, 2, None, "#e08a2a")):
        q = [P[a], P[b], P[5], P[4]]
        emit("vc", q + q, [(0, 1, 2, 3), (7, 6, 5, 4)], col)
    for a, b, t in ((0, 3, 4), (1, 2, 5)):
        q = [P[a], P[b], P[t]]
        emit("vc", q + q, [(0, 1, 2), (5, 4, 3)], "#c8701c")
    q = [(x - .34, .025, z + d + .004), (x + .34, .025, z + d + .004), (x + .02, .95, z + .30)]
    emit("vc", q + q, [(0, 1, 2), (5, 4, 3)], "#3a2a1e")
    box("vc", (x, .008, z), (2.5, .016, 2.1), "#5f7f56", bevel=.004)
    for a, b in ((0, 5), (2, 4)):
        pipe("chrome", [P[a], tuple(np.array(P[a]) * .5 + np.array(P[b]) * .5 + (0, .06, 0)), P[b]], .010, n=6)


def pine(x, z):
    lathe("vc", (x, 0, z), [(.20, 0), (.24, .28), (.22, .28), (.05, .27), (.04, .5)], "#8a5a34", 14)
    for k, (r_, y) in enumerate(((.52, .42), (.44, .78), (.34, 1.14), (.22, 1.48))):
        lathe("vc", (x, y, z), [(.05, .04), (r_, 0), (r_ * .55, .26), (.02, .56)], "#3f6a48" if k % 2 else "#4a7752", 14)


def log(x, z):
    pipe("vc", [(x - .8, .24, z), (x + .8, .24, z)], .21, "#7a5232", 14)
    for q in (-1, 1):
        lathe("vc", (x + q * .5, 0, z), [(.12, 0), (.12, .1)], "#5a3a22", 10)
        pipe("vc", [(x + q * .8, .24, z), (x + q * .815, .24, z)], .18, "#d9b27a", 14)


def fire(x, z):
    """Stone ring with a pretend fire."""
    for k in range(9):
        a = k / 9 * 2 * math.pi
        lathe("vc", (x + .36 * math.cos(a), 0, z + .36 * math.sin(a)), [(.11, 0), (.13, .06), (.09, .14), (0, .16)], ["#8a8a86", "#77766f", "#9c9b94"][k % 3], 9)
    for k in range(4):
        a = k * math.pi / 4
        pipe("vc", [(x - .24 * math.cos(a), .06, z - .24 * math.sin(a)), (x + .24 * math.cos(a), .14, z + .24 * math.sin(a))], .035, "#5a3a22", 8)
    for k, (r_, h_, c_) in enumerate(((.13, .42, "#e8622a"), (.09, .32, "#f2a83a"), (.05, .22, "#ffe08a"))):
        lathe("vc", (x, .12, z), [(r_ * .6, 0), (r_, h_ * .3), (r_ * .5, h_ * .7), (0, h_)], c_, 10)


def kayak(x, z):
    """Standing on end against the right wall."""
    for q, col in ((-.7, "#d8302a"), (.5, "#e8b02a")):
        V, F = [], []
        n, m_ = 16, 12
        for i in range(n):
            t = i / (n - 1)
            r_ = .30 * math.sin(math.pi * min(.985, max(.015, t))) ** .6
            for k in range(m_):
                a = 2 * math.pi * k / m_
                V.append((x + r_ * .55 * math.cos(a), .02 + t * 3.0, z + q + r_ * math.sin(a)))
        for i in range(n - 1):
            for k in range(m_):
                a, b = i * m_ + k, i * m_ + (k + 1) % m_
                F.append((a, a + m_, b + m_, b))
        emit("vc", V, F, col, smooth=True)
        box("vc", (x - .155, 1.45, z + q), (.03, .62, .30), "#1f2224", bevel=.012)


def climb(x, z0, z1):
    """Coloured holds up the right wall behind everything."""
    r_ = random.Random(4)
    for _ in range(46):
        z = r_.uniform(-6.1, -5.0) if r_.random() < .4 else r_.uniform(2.6, 6.0)
        y = r_.uniform(.3, 3.4)
        s_ = r_.uniform(.05, .10)
        box("vc", (x - .03, y, z), (.08, s_, s_ * r_.uniform(.9, 1.7)), r_.choice(["#d8302a", "#e8b02a", "#2f7fb8", "#5f9a4a", "#8a4fa0"]), bevel=.02)


def tatami(x, z):
    box("wood", (x, .12, z), (1.9, .24, 1.3), bevel=.012)
    for q in (-.46, .46):
        box("vc", (x + q, .25, z), (.88, .03, 1.24), "#b9b27a", bevel=.004)
        for e in (-.42, .42):
            box("vc", (x + q + e, .267, z), (.04, .004, 1.24), "#2a3a2c", bevel=.001)


def bonsai(x, z):
    y = .265
    box("vc", (x, y + .17, z), (.62, .05, .38), "#3a2418", bevel=.01)
    for a in (-.26, .26):
        box("vc", (x + a, y + .07, z), (.04, .15, .32), "#3a2418", bevel=.005)
    box("vc", (x, y + .25, z), (.40, .11, .26), "#2f4f6a", bevel=.02)
    pipe("vc", [(x - .02, y + .30, z), (x + .06, y + .44, z), (x - .04, y + .56, z), (x + .10, y + .68, z)], .022, "#5a3c26", 8)
    for dx, dy, r_ in ((.10, .70, .17), (-.14, .58, .13), (.24, .56, .11), (.0, .80, .11)):
        lathe("vc", (x + dx, y + dy, z), [(0, -.01), (r_, .02), (r_ * .8, .09), (0, .13)], "#3f6a3c", 14)


def vending(x, z):
    """Faces the room from the right wall."""
    col = "#d8262f" if z < 3 else "#1f5fb0"
    box("vc", (x + .08, .95, z), (.66, 1.9, .78), col, bevel=.02)
    box("vc", (x - .255, 1.28, z), (.02, .92, .66), "#f4f8fa", bevel=.006)
    for r_ in range(3):
        for k in range(6):
            lathe("vc", (x - .285, 1.52 - r_ * .29, z - .26 + k * .104), [(.03, 0), (.032, .02), (.032, .13), (.024, .155), (0, .156)], random.choice(["#d8262f", "#f0b52a", "#3f8f5a", "#2f6fb8", "#e9e6dc", "#8a5a34"]), 10)
        box("vc", (x - .28, 1.505 - r_ * .29, z), (.05, .012, .64), "#a9b0b4", bevel=.002)
    box("vc", (x - .26, .42, z), (.02, .16, .5), "#17181a", bevel=.006)


def noren(x, z):
    """Split curtain over the door, on the inside."""
    pipe("wood", [(x - 1.05, 2.52, z - .1), (x + 1.05, 2.52, z - .1)], .02, n=8)
    for k in range(4):
        a = x - 1.0 + k * .5
        V, n = [], 8
        for i in range(n + 1):
            for y in (2.5, 1.98):
                V.append((a + .47 * i / n, y, z - .1 + .012 * math.sin(i * 1.7 + k)))
        F = [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(n)]
        emit("vc", [(p[0], p[1], p[2] + .006) for p in V] + [(p[0], p[1], p[2] - .006) for p in V], F + [tuple(len(V) + q for q in f[::-1]) for f in F], "#1d2c55", smooth=True)


def lantern(x, z):
    pipe("vc", [(x, H, z), (x, H - .42, z)], .005, "#1d1510", 5)
    lathe("vc", (x, H - .50, z), [(.10, 0), (.10, .07), (.0, .08)], "#1b1614", 18)
    prof = [(.10, 0)] + [(.10 + .10 * math.sin(math.pi * (i + .5) / 12) + (.006 if i % 2 else 0), .02 + i * .034) for i in range(12)] + [(.10, .44)]
    lathe("vc", (x, H - .94, z), prof, "#ffe2b0", 22)
    lathe("vc", (x, H - .99, z), [(.0, 0), (.10, .0), (.10, .06)], "#1b1614", 18)


# ---------- home ----------
def blob(c, rx, ry, rz, col, r=0):
    """Squashed ball for pillows, cushions and the cat."""
    V, F, n, m = [], [], 20, 10
    for i in range(m + 1):
        a = math.pi * i / m
        for j in range(n):
            t = 2 * math.pi * j / n
            V.append(rot((rx * math.sin(a) * math.cos(t), ry * math.cos(a), rz * math.sin(a) * math.sin(t)), c, r))
    for i in range(m):
        for j in range(n):
            p, q = i * n + j, i * n + (j + 1) % n
            F.append((p, q, q + n, p + n))
    emit("vc", V, F, col, smooth=True)


def bed(x, z):
    """Headboard on the right wall."""
    box("wood", (x + 1.08, .62, z), (.08, 1.0, 1.7), bevel=.03)
    box("wood", (x, .20, z), (2.14, .20, 1.62), bevel=.02)
    box("vc", (x, .40, z), (2.06, .24, 1.56), "#efe9dc", bevel=.07)
    box("vc", (x - .34, .47, z), (1.44, .16, 1.68), "#3f5a66", bevel=.07)
    box("vc", (x + .44, .565, z), (.30, .05, 1.66), "#e9e0cc", bevel=.022)
    for q in (-.38, .38):
        blob((x + .80, .60, z + q), .21, .09, .33, "#f4efe4", 4 * q)
    blob((x + .56, .64, z + .1), .10, .15, .20, "#c98e4b", 12)
    # the cat has the best spot
    blob((x - .62, .62, z - .30), .20, .085, .16, "#2b2724")
    blob((x - .80, .645, z - .22), .075, .065, .07, "#2b2724")
    for q in (-.03, .035):
        lathe("vc", (x - .81, .69, z - .22 + q), [(.018, 0), (.0, .035)], "#2b2724", 6)
    pipe("vc", [(x - .46, .60, z - .20), (x - .50, .585, z - .12), (x - .62, .58, z - .10), (x - .74, .58, z - .13)], .018, "#2b2724", 8)


def nightstand(x, z):
    box("wood", (x, .28, z), (.44, .50, .44), bevel=.012)
    box("vc", (x - .226, .34, z), (.012, .18, .36), "#a9764a", bevel=.004)
    lathe("vc", (x, .53, z), [(.07, 0), (.075, .02), (.045, .06), (.06, .14), (.03, .22), (.012, .24), (.012, .30)], "#c9764a", 20)
    lathe("vc", (x, .78, z), [(.15, 0), (.10, .20), (.095, .20), (.145, 0)], "#fff0cf", 24)
    for k in range(3):
        box("vc", (x - .12, .545 + k * .025, z - .08), (.13, .022, .18), PAL[k * 3], r=k * 7, bevel=.002)


def sofa(x, z):
    """Faces the back wall."""
    c = "#a8583a"
    box("vc", (x, .24, z), (2.0, .24, .86), c, bevel=.05)
    box("vc", (x, .56, z + .34), (2.0, .56, .20), c, bevel=.08)
    for q in (-.92, .92):
        box("vc", (x + q, .42, z), (.18, .42, .88), c, bevel=.07)
    for q in (-.42, .42):
        box("vc", (x + q, .42, z - .06), (.82, .15, .68), "#b5633f", bevel=.055)
        box("vc", (x + q, .66, z + .20), (.78, .36, .16), "#b5633f", bevel=.06, tilt=8)
    blob((x - .64, .62, z + .06), .19, .17, .075, "#d9b36a", 14)
    blob((x + .66, .62, z + .06), .19, .17, .075, "#3f6f73", -10)
    for q in (-.85, .85):
        for p in (-.32, .32):
            lathe("vc", (x + q, 0, z + p), [(.02, 0), (.03, .13)], "#3a2418", 8)


def table(x, z):
    box("wood", (x, .36, z), (1.0, .04, .52), bevel=.012)
    for q in (-.42, .42):
        for p in (-.20, .20):
            box("wood", (x + q, .17, z + p), (.045, .34, .045), bevel=.004)
    for k in range(4):
        box("vc", (x - .22, .39 + k * .014, z + .02), (.23, .012, .30), PAL[(k * 3 + 1) % len(PAL)], r=k * 9 - 12, bevel=.001)
    lathe("vc", (x + .26, .38, z - .04), [(.035, 0), (.042, .01), (.042, .09), (.036, .09), (.034, .02), (.0, .015)], "#e4dccb", 18)


def sideboard(x, z):
    """Under the window. Finished collections stand on it."""
    box("wood", (x, .43, z), (2.5, .62, .42), bevel=.012)
    for k in range(4):
        box("vc", (x - .93 + k * .62, .43, z - .216), (.58, .54, .014), "#9c6d44", bevel=.004)
        lathe("vc", (x - .70 + k * .62 - (.46 if k % 2 else 0) + (.0 if k % 2 else -.0), .47, z - .232), [(.0, 0), (.012, .004), (.0, .012)], "#c9a45a", 8)
    for q in (-1.1, 1.1):
        for p in (-.14, .14):
            lathe("vc", (x + q, 0, z + p), [(.016, 0), (.026, .13)], "#3a2418", 8)


for k_, *a_ in L.get("decor", []):
    globals()[k_](*a_)

# ---------- meshes ----------
objs = []
for k, b in B.items():
    if not b["v"]:
        continue
    uv = b["uv"]
    me = bpy.data.meshes.new(k)
    me.from_pydata(b["v"], [], b["f"])
    me.materials.append(M[k])
    me.polygons.foreach_set("use_smooth", SMOOTH[k])
    lay = me.uv_layers.new(name="UVMap")
    li = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get("vertex_index", li)
    V = np.array(b["v"])
    U = np.zeros((len(li), 2), np.float32)
    has = np.array([q is not None for q in uv])
    Uv = np.array([q if q is not None else (0, 0) for q in uv], np.float32)
    U[has[li]] = Uv[li][has[li]]
    for p in me.polygons:  # box projection for everything without its own mapping
        if not has[li[p.loop_start]]:
            n = np.abs(np.array(p.normal))
            ax = int(n.argmax())
            q = [a for a in range(3) if a != ax]
            for l in range(p.loop_start, p.loop_start + p.loop_total):
                w_ = V[li[l]]
                U[l] = (w_[q[0]], w_[q[1]])
    lay.data.foreach_set("uv", U.ravel())
    ca = me.color_attributes.new(name="Color", type="FLOAT_COLOR", domain="POINT")
    ca.data.foreach_set("color", np.c_[np.array(b["c"], np.float32), np.ones(len(b["c"]), np.float32)].ravel())
    me.color_attributes.active_color = ca
    me.update()
    ob = bpy.data.objects.new(k, me)
    bpy.context.scene.collection.objects.link(ob)
    objs.append(ob)

nobake = {"glass", "sky", "light"}
targets = [o for o in objs if o.name not in nobake]
bpy.ops.object.select_all(action="DESELECT")
for o in targets:
    o.data.uv_layers.new(name="Light")
    o.data.uv_layers["Light"].active = True
    o.data.uv_layers.active = o.data.uv_layers["Light"]
    o.select_set(True)
bpy.context.view_layer.objects.active = targets[0]
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.0021, area_weight=0, correct_aspect=True, scale_to_bounds=False)
bpy.ops.object.mode_set(mode="OBJECT")
json.dump(SIGNS, open(os.path.join(HERE, f"../../src/data/signs{SUF}.json"), "w"))
print("tris", sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs), "signs", len(SIGNS), flush=True)

# ---------- bake ----------
if not A.no_bake:
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = A.samples
    sc.cycles.max_bounces = 6
    sc.cycles.diffuse_bounces = 5
    sc.cycles.use_denoising = False
    sc.cycles.sample_clamp_indirect = 4
    sc.render.bake.margin = 6
    wd = bpy.data.worlds.new("w")
    sc.world = wd
    wd.use_nodes = True
    wd.node_tree.nodes["Background"].inputs[0].default_value = (.55, .72, 1, 1)
    wd.node_tree.nodes["Background"].inputs[1].default_value = .9
    for o in objs:
        if o.name in ("glass", "sky"):
            o.hide_render = True
    sun = bpy.data.lights.new("sun", "SUN")
    sun.energy = 7
    sun.color = (1, .83, .62)
    sun.angle = .02
    so = bpy.data.objects.new("sun", sun)
    so.rotation_euler = (math.radians(61), 0, math.radians(-22))
    sc.collection.objects.link(so)
    for x_, z_ in LIGHTS:
        li_ = bpy.data.lights.new("a", "AREA")
        li_.shape = "RECTANGLE"
        li_.size, li_.size_y = 1.3, .36
        li_.energy = 74
        li_.color = (1, .965, .90) if MAIN else srgb(T["light"])
        lo_ = bpy.data.objects.new("a", li_)
        lo_.location = (x_, -z_, H - .085)
        sc.collection.objects.link(lo_)
    pm = nodemat("proxy", "#8a8078")
    for c_, s_ in proxies:
        bpy.ops.mesh.primitive_cube_add(size=1, location=(c_[0], -c_[2], c_[1]))
        p_ = bpy.context.object
        p_.scale = (s_[0], s_[2], s_[1])
        p_.data.materials.append(pm)
    import cv2
    from PIL import Image

    # Blender pads each object on its own and overwrites its neighbours in a shared
    # image, so bake one joined copy instead of the separate meshes
    copies = []
    for o in targets:
        d_ = o.copy()
        d_.data = o.data.copy()
        sc.collection.objects.link(d_)
        copies.append(d_)
        o.hide_render = True
    whole = join(copies, "whole")

    def bake(size, samples, passes, margin):
        """Bake every surface into one float image, returned top row first."""
        img = bpy.data.images.new("lm", size, size, float_buffer=True, alpha=False)
        for o in targets:
            for m_ in o.data.materials:
                n = m_.node_tree.nodes.get("LM") or m_.node_tree.nodes.new("ShaderNodeTexImage")
                n.name = "LM"
                n.image = img
                m_.node_tree.nodes.active = n
        bpy.ops.object.select_all(action="DESELECT")
        whole.select_set(True)
        bpy.context.view_layer.objects.active = whole
        sc.cycles.samples = samples
        bpy.ops.object.bake(type="DIFFUSE", pass_filter=passes, use_clear=True, margin=margin)
        px = np.empty(size * size * 4, np.float32)
        img.pixels.foreach_get(px)
        return np.ascontiguousarray(px.reshape(size, size, 4)[::-1, :, :3])

    # direct light is sharp and nearly noise free; bounce light is soft, so bake it
    # smaller with more samples and smooth it without crossing island edges
    direct = bake(A.size, max(8, A.samples // 3), {"DIRECT"}, 6)
    print("direct done", flush=True)
    bounce = bake(A.size // 2, A.samples * 2, {"INDIRECT"}, 6)
    bounce = cv2.resize(denoise_lightmap(bounce), (A.size, A.size), interpolation=cv2.INTER_LINEAR)
    px = denoise_lightmap(direct) + bounce
    SCALE = 4.0
    e = np.clip(px / SCALE, 0, 1)
    e = np.where(e <= .0031308, e * 12.92, 1.055 * e ** (1 / 2.4) - .055)
    Image.fromarray((e * 255 + .5).astype(np.uint8)).save(os.path.join(OUT, f"lightmap{SUF}.jpg"), quality=93)
    print("lightmap mean", px.mean(), "p99", np.percentile(px, 99), flush=True)
    for m_ in bpy.data.materials:  # keep the bake image out of the export
        if m_.node_tree and m_.node_tree.nodes.get("LM"):
            m_.node_tree.nodes.remove(m_.node_tree.nodes["LM"])
for o in objs:
    if o.name in nobake:
        o.data.uv_layers.new(name="Light")
    o.hide_render = False
export(os.path.join(OUT, f"store{SUF}.glb"), objs)
