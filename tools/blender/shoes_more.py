"""Sneaker and casual shoe shapes that differ in more than paint: visible air, springs, moulded
shells, pods, thick foam, slim racers, platforms, moccasins, pull-on boots, sandals.

  python tools/blender/shoes_more.py [names]
"""
import math
import os
import sys
from types import SimpleNamespace

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa
from props import cli, grid_faces, mt, shoe, tube  # noqa
from props_more import around, loft, pair, plan, put, ribbon, slab  # noqa

PI = math.pi
smooth = lambda a, b, t: (lambda u: u * u * (3 - 2 * u))(min(1, max(0, (t - a) / (b - a))))
hump = lambda t, c, w: math.exp(-((t - c) / w) ** 2)
TOE = lambda t: .009 * max(0, (t - .72) / .28) ** 2


def num(f, *a):
    return f(*a) if callable(f) else f


def stack(c, levels, mats=("outsole", "sole", "trim", "inner"), bottom="outsole"):
    """Sole from rings, bottom first: (outset, height, slot of the band below). Outset and height may be
    functions of t; the slot may be a function of t too. Height 0..1 is a share of the foot's own height."""
    T, X, W, S, N = c.T, c.X, c.W, c.S, c.N
    ring = [(X[i], W[i], S[i], T[i]) for i in range(N)] + [(X[i], -W[i], S[i], T[i]) for i in range(N)][::-1]
    R, v, f, fm = len(ring), [], [], []
    for ex, h, _ in levels:
        for x, w, s, t in ring:
            e = num(ex, t)
            sg = 1 if w >= 0 else -1
            v.append((x + e * (max(0, (t - .8) / .2) ** 2 - max(0, (.12 - t) / .12) ** 2) * (1.5 if e < .005 else .8), sg * max(.001, abs(w) + e), num(h, t) * s))
    for l in range(1, len(levels)):
        for k in range(R):
            a, b = (l - 1) * R + k, (l - 1) * R + (k + 1) % R
            f.append((a, a + R, b + R, b))
            fm.append(mats.index(num(levels[l][2], ring[k][3])))
    for k in range(N - 1):
        f.append((k, k + 1, R - 2 - k, R - 1 - k))
        fm.append(mats.index(bottom))
    c.parts.append(mesh_object("sole", v, f, [(.5, .5)] * len(v), mats=[mt(m) for m in mats], face_mats=fm))


def line(c, pts, r, mat, sides=6, uv=(.5, .5), closed=False):
    v, f = tube([tuple(map(float, p)) for p in pts], r, sides, closed)
    c.parts.append(mesh_object("line", v, f, [uv] * len(v), mt(mat)))


def at(c, t, s, out=0.0):
    """Point on the upper: t heel to toe, s up from the sole."""
    i = min(c.N - 1, int(np.searchsorted(c.T, t)))
    y, z = c.section(i, s * c.reach[i])
    return float(c.X[i]), y + out, z


RUN = dict(tongue=.022, flare=.010, top=(.080, .086, .078, .068, .074, .070, .056, .048, .042, .026))


def airmax():
    win = lambda t: "trim" if .05 < t < .40 or .52 < t < .90 else "sole"

    def sole(c):
        toe = lambda a: lambda t: a + TOE(t) / .034
        stack(c, [(-.006, toe(0), ""), (.003, toe(.03), "outsole"), (.0055, toe(.16), "outsole"), (.0055, toe(.19), "sole"),
                  (.0075, toe(.40), win), (.0060, toe(.62), win), (.0085, toe(.68), "sole"), (.0065, .98, "sole"), (.0005, 1.14, "sole")])
        # posts inside the bubble
        for t in [*np.linspace(.09, .37, 8), *np.linspace(.55, .87, 9)]:
            i = int(np.searchsorted(c.T, t))
            for sg in (1, -1):
                w, s = c.W[i] + .0068, c.S[i]
                line(c, [(c.X[i], sg * w, s * .17 + TOE(t)), (c.X[i], sg * (w + .001), s * .40 + TOE(t)), (c.X[i], sg * w, s * .66 + TOE(t) * .6)], .0016, "sole", 5)
    shoe("airmax", sole=sole, sole_h=(.050, .050, .047, .042, .037, .034, .033, .033, .034, .037), **RUN)


def shox():
    def sole(c):
        # the back half of the midsole floats; the front half reaches the ground
        up = lambda t: 1 - smooth(.33, .47, t)
        low = lambda t: up(t) * .62 + TOE(t) / .03
        stack(c, [(-.004, low, ""), (.003, lambda t: low(t) + .05, lambda t: "sole" if t < .4 else "outsole"), (.0045, lambda t: low(t) + .16 * (1 - up(t)) + .04, lambda t: "sole" if t < .4 else "outsole"),
                  (.0055, lambda t: max(low(t) + .1, .8), "sole"), (.0045, 1.0, "sole"), (0, 1.13, "sole")])
        n = int(np.searchsorted(c.T, .41))
        ring = [(c.X[i], c.W[i] + .006) for i in range(n)] + [(c.X[i], -c.W[i] - .006) for i in range(n)][::-1]
        R = np.array([[(x * k + c.X[n // 2] * (1 - k), y * k, z) for x, y in ring] for k, z in ((.96, 0), (1, .002), (1, .0075), (.97, .0095))])
        put(c.parts, loft(R), "outsole")
        for t in (.07, .20, .335):
            i = int(np.searchsorted(c.T, t))
            for sg in (1, -1):
                y = sg * max(.012, c.W[i] - .0085)
                top = c.S[i] * .66
                prof = [(.0095, .007), (.0110, .011), (.0088, .015), (.0088, top - .009), (.0110, top - .005), (.0095, top)]
                a = np.linspace(0, 2 * PI, 14, endpoint=False)
                put(c.parts, loft(np.array([[(c.X[i] + r * math.cos(b), y + r * math.sin(b), z) for b in a] for r, z in prof])), "trim")
    shoe("shox", sole=sole, sole_h=(.056, .056, .054, .046, .036, .031, .030, .030, .031, .033), **RUN)


def foamposite():
    def mold(t, s, y, z):
        # deep grooves sweeping forward from the heel
        g = math.sin((s * 5.2 - t * 5.5 + .8) * PI)
        k = smooth(.02, .15, t) * (1 - smooth(.80, .95, t)) * smooth(.04, .16, s) * (1 - smooth(.80, 1, s))
        return y + math.copysign(.0026 * k * math.copysign(abs(g) ** .6, g), y), z

    def sole(c):
        toe = lambda a: lambda t: a + TOE(t) / .03
        stack(c, [(-.004, toe(0), ""), (.002, toe(.05), "outsole"), (.0035, toe(.20), "outsole"), (.0042, lambda t: .26 + .30 * hump(t, .42, .13) + TOE(t) / .03, "outsole"), (.0042, lambda t: .27 + .30 * hump(t, .42, .13) + TOE(t) / .03, "sole"), (.0040, .98, "sole"), (0, 1.12, "sole")])
    shoe("foamposite", mold=mold, sole=sole, top=(.118, .132, .124, .106, .094, .080, .063, .054, .047, .031), collar=.37, laces=6, tongue=.024, open_w=.66, low=1900)


def pods():
    def sole(c):
        wave = lambda a, k: lambda t: a + k * math.sin(t * 21 + .6) + TOE(t) / .04
        fat = lambda b, k: lambda t: b + .007 * smooth(.32, 0, t) + k * max(0, math.sin(t * 21 + .6))
        stack(c, [(-.004, lambda t: TOE(t) / .04, ""), (.004, lambda t: .05 + TOE(t) / .04, "outsole"), (fat(.006, .002), lambda t: .14 + TOE(t) / .04, "outsole"), (fat(.0085, .004), wave(.28, .04), "sole"),
                  (fat(.0085, .004), wave(.44, .05), "sole"), (fat(.0015, 0), wave(.53, .05), "sole"), (fat(.0015, 0), wave(.55, .05), "trim"), (fat(.0065, 0), wave(.68, .04), "trim"), (.0065, .96, "trim"), (.0005, 1.12, "trim")])
    shoe("pods", sole=sole, tongue=.024, sole_h=(.056, .056, .053, .048, .044, .041, .039, .038, .039, .041), top=(.076, .084, .078, .070, .076, .072, .058, .049, .042, .026))


def cushion():
    """Maximum foam: tall, wide and rolled up at both ends."""
    def sole(c):
        roll = lambda a: lambda t: a + (.012 * max(0, (t - .62) / .38) ** 1.8 + .008 * max(0, (.16 - t) / .16) ** 1.6) / .05
        stack(c, [(-.004, roll(0), ""), (.004, roll(.05), "outsole"), (.0075, roll(.13), "outsole"), (.0080, roll(.14), "sole"), (.0115, roll(.40), "sole"),
                  (.0105, lambda t: .66 + .05 * math.sin(t * 9), "sole"), (.0065, lambda t: .69 + .05 * math.sin(t * 9), "trim"), (.0085, .92, "trim"), (.0045, 1.12, "trim"), (.0002, 1.20, "trim")])
    lift = lambda t: .008 * max(0, (t - .7) / .3) ** 1.7
    shoe("cushion", sole=sole, lift=lift, sole_h=(.054, .054, .052, .050, .048, .046, .044, .042, .041, .041), tongue=.024, top=(.076, .084, .074, .062, .068, .064, .052, .046, .041, .026))


def slim():
    """Seventies racer: hardly any sole and a low, narrow toe."""
    def sole(c):
        stack(c, [(-.002, lambda t: TOE(t) * .6 / .014, ""), (.001, lambda t: .12 + TOE(t) * .6 / .014, "outsole"), (.0014, lambda t: .40 + TOE(t) * .5 / .014, "outsole"), (.0014, lambda t: .42 + TOE(t) * .5 / .014, "sole"), (.0014, 1.02, "sole"), (0, 1.25, "sole")])

    def extra(c):
        # tab that wraps over the heel
        R = []
        for s in np.linspace(.62, 1.0, 7):
            row = []
            for sg, i in [(1, k) for k in range(6, -1, -1)] + [(-1, k) for k in range(7)]:
                y, z = c.section(i, s * c.reach[i])
                row.append((c.X[i] - (.0025 if i < 2 else 0), sg * (y + .0016), z + .0008))
            R.append(row)
        R = np.array(R)
        v, f = loft(R, wrap=False, caps=False)
        c.parts.append(mesh_object("tab", v, f, [(.5, .5)] * len(v), mt("trim")))
    shoe("slim", sole=sole, extra=extra, sole_h=(.019, .019, .017, .015, .014, .013, .013, .013, .013, .014), width=(.027, .031, .033, .031, .030, .037, .043, .040, .029, .008),
         top=(.076, .080, .070, .060, .068, .062, .049, .041, .035, .022), tongue=.020, laces=6)


def platform():
    def sole(c):
        toe = lambda a: lambda t: a + TOE(t) * .5 / .046
        stack(c, [(-.001, toe(0), ""), (.002, toe(.02), "outsole"), (.0025, toe(.13), "outsole"), (.0025, toe(.14), "sole"), (.0030, toe(.50), "sole"), (.0024, toe(.53), "trim"), (.0024, toe(.57), "trim"), (.0030, .60, "sole"), (.0026, 1.02, "sole"), (0, 1.10, "sole")])
    shoe("platform", sole=sole, sole_h=(.047, .047, .046, .045, .044, .043, .043, .043, .043, .044), tongue=.018)


def wallabee():
    """Two pieces of suede folded up from the sole and gathered round the toe, on a slab of crepe."""
    def sole(c):
        rough = lambda b: lambda t: b + .0007 * math.sin(t * 173) + .0005 * math.sin(t * 91)
        toe = lambda a: lambda t: a + TOE(t) * .35 / .024
        stack(c, [(rough(-.001), toe(0), ""), (rough(.003), toe(.06), "sole"), (rough(.0036), toe(.5), "sole"), (rough(.0042), 1.02, "sole"), (0, 1.22, "sole")], bottom="sole")

    def extra(c):
        # raised, gathered seam round the toe
        P = []
        for t in np.linspace(.60, .955, 26):
            x, y, z = at(c, t, .74)
            P.append((x, y, z + .0012))
        x, y, z = at(c, .965, .55)
        ring = [(p[0], p[1], p[2]) for p in P] + [(x + .004, y * f, z + .004) for f in np.linspace(.7, -.7, 7)] + [(p[0], -p[1], p[2]) for p in P[::-1]]
        line(c, ring, .0030, "main", 7, (.80, .30))
        for k, p in enumerate(ring[::2]):
            q = ring[min(len(ring) - 1, k * 2 + 1)]
            d = np.array([p[0] - .7 * c.L * .28 - .0, p[1], 0])
            d = d / (np.linalg.norm(d) + 1e-9)
            line(c, [np.array(p) - d * .0034 + (0, 0, .0012), np.array(p) + (0, 0, .0030), np.array(p) + d * .0030 + (0, 0, .0006)], .0008, "lace", 4)
    shoe("wallabee", sole=sole, extra=extra, top=(.088, .094, .088, .082, .078, .070, .060, .054, .050, .040), width=(.030, .035, .037, .037, .038, .045, .050, .049, .041, .018), collar=.36, laces=2, eye=.17, tongue=.016, open_w=.70,
         sole_h=(.026, .025, .024, .022, .021, .020, .020, .020, .020, .021))


PULL = dict(apron=True, laces=0, collar=.42, open_w=.74)


def sheepskin():
    def sole(c):
        toe = lambda a: lambda t: a + TOE(t) * .3 / .02
        stack(c, [(-.002, toe(0), ""), (.002, toe(.08), "outsole"), (.0032, toe(.5), "outsole"), (.0032, toe(.52), "sole"), (.0030, 1.0, "sole"), (0, 1.16, "sole")])

    def extra(c):
        # fleece rolling out of the top, a seam down the side and a heel patch
        n = int(np.searchsorted(c.T, c.collar)) + 1
        P = [(c.X[i], c.section(i, c.reach[i])[0], c.section(i, c.reach[i])[1]) for i in range(n)]
        ring = P + [(P[-1][0] + .004, 0, P[-1][2] + .001)] + [(x, -y, z) for x, y, z in P[::-1]] + [(P[0][0] - .003, 0, P[0][2])]
        r = np.array(ring)
        bump = np.array([(0, 0, .0016 * math.sin(k * 2.4)) for k in range(len(r))])
        line(c, r + bump + (0, 0, .001), .0062, "inner", 8, closed=True)
        for sg in (1, -1):
            line(c, [(lambda q: (q[0], sg * (q[1] + .0006), q[2]))(at_smooth(c, .27 + .05 * (1 - s), s)) for s in np.linspace(.04, .97, 14)], .0015, "trim", 5)
        v, f = [], []
        for a, z in ((-1, .040), (1, .040), (1, .062), (-1, .062)):
            v.append((c.X[0] - .0048, a * .011, z + .01))
        c.parts.append(mesh_object("patch", v, [(0, 1, 2, 3)], [(.5, .5)] * 4, mt("trim")))
    shoe("sheepskin", sole=sole, extra=extra, **PULL, top=(.176, .180, .178, .172, .150, .098, .074, .064, .057, .040), width=(.036, .044, .048, .048, .044, .046, .051, .050, .041, .016),
         sole_h=(.024, .024, .023, .022, .022, .022, .022, .022, .022, .023), low=1700)


def chelsea():
    def sole(c):
        heel = lambda t: 1 if t < .30 else 0
        toe = lambda t: TOE(t) * .5 / .026 + .30 * smooth(.29, .32, t) * (1 - smooth(.42, .56, t))
        stack(c, [(-.001, toe, ""), (.002, lambda t: toe(t) + .05, "outsole"), (.0028, lambda t: max(toe(t) + .1, .60), "outsole"), (.0034, lambda t: max(toe(t) + .1, .62), "sole"), (.0034, 1.0, "sole"), (0, 1.14, "sole")])

    def extra(c):
        # elastic gore, one each side, and pull tabs front and back
        for sg in (1, -1):
            G = []
            for s in np.linspace(.34, .985, 9):
                half = .035 + .055 * smooth(.3, 1, s)
                G.append([(x, sg * (y + .0011 + .0005 * (k % 2)), z) for k, (x, y, z) in enumerate(at_smooth(c, .235 + half * q, s) for q in np.linspace(-1, 1, 11))])
            v, f = loft(np.array(G), wrap=False, caps=False)
            c.parts.append(mesh_object("gore", v, f if sg < 0 else [q[::-1] for q in f], [(.5, .5)] * len(v), mt("trim")))
        for x, z in ((c.X[0] - .003, .139), (float(np.interp(c.collar, c.T, c.X)) + .003, .134)):
            line(c, [(x, -.009, z - .014), (x, -.009, z + .010), (x, 0, z + .017), (x, .009, z + .010), (x, .009, z - .014)], .0022, "trim", 6)
    shoe("chelsea", sole=sole, extra=extra, **PULL, top=(.122, .128, .126, .122, .112, .082, .063, .054, .047, .031), width=(.031, .036, .038, .038, .036, .041, .046, .044, .035, .011),
         sole_h=(.028, .028, .027, .025, .024, .024, .024, .024, .024, .025))


def boot():
    """Six-inch lace-up: padded collar, a real heel, a cleated welted sole."""
    def sole(c):
        lift = lambda t: TOE(t) * .55 / .030 + .34 * smooth(.27, .30, t) * (1 - smooth(.40, .54, t))
        cleat = lambda a: lambda t: a + lift(t) + (.13 if math.sin(t * 74) > .1 else 0)
        stack(c, [(-.004, cleat(0), ""), (.0035, cleat(.02), "outsole"), (.0045, lambda t: .30 + lift(t), "outsole"), (.0045, lambda t: max(.36 + lift(t), .62), "outsole"),
                  (.0058, lambda t: max(.38 + lift(t), .68), "sole"), (.0058, 1.0, "sole"), (.0012, 1.10, "sole")])

    def extra(c):
        # padded cuff round the ankle opening
        n = int(np.searchsorted(c.T, c.collar - .01))
        P = [(float(c.X[i]) - (.004 if i == 0 else 0), sg * q, z) for sg, rng in ((1, range(n, -1, -1)), (-1, range(0, n + 1))) for i in rng for q, z in [c.section(i, c.reach[i] * .97)]]
        P = [p for i, p in enumerate(P) if i == 0 or math.dist(p, P[i - 1]) > .004]
        line(c, P, .0050, "trim", 9)
        # pull loop
        x, z = float(c.X[0]) - .004, .172
        line(c, [(x, -.008, z - .02), (x - .003, -.008, z + .012), (x - .003, 0, z + .020), (x - .003, .008, z + .012), (x, .008, z - .02)], .0020, "trim", 6)

    def mold(t, s, y, z):
        # the leather cinches above the heel and opens again at the cuff
        k = smooth(.50, .10, t) if t < .5 else 0
        h = (z - .03) / .13
        return y * (1 - .16 * k * hump(h, .52, .30)), z
    shoe("boot", sole=sole, extra=extra, mold=mold, top=(.160, .162, .160, .152, .116, .084, .064, .056, .050, .034), collar=.36, laces=7, tongue=.016, open_w=.60,
         sole_h=(.034, .034, .033, .031, .030, .030, .030, .030, .030, .031), width=(.031, .036, .037, .035, .034, .040, .046, .045, .036, .012), low=1700)


def boatshoe():
    def sole(c):
        toe = lambda a: lambda t: a + TOE(t) * .5 / .018
        stack(c, [(-.002, toe(0), ""), (.002, toe(.10), "sole"), (.0030, toe(.45), "sole"), (.0030, 1.0, "sole"), (0, 1.2, "sole")], bottom="sole")

    def extra(c):
        # rawhide lace threaded round the opening and tied over the tongue
        n = int(np.searchsorted(c.T, .46))
        for sg in (1, -1):
            P = [(c.X[i], sg * (c.section(i, c.reach[i] * .80)[0] + .0014), c.section(i, c.reach[i] * .80)[1]) for i in range(1, n)]
            for a in range(0, len(P) - 3, 5):
                line(c, P[a:a + 4], .0017, "lace", 5)
        P = [at(c, t, .72) for t in np.linspace(.60, .94, 20)]
        x, y, z = at(c, .955, .55)
        line(c, [(p[0], p[1], p[2] + .001) for p in P] + [(x + .003, y * f, z + .003) for f in (.6, .2, -.2, -.6)] + [(p[0], -p[1], p[2] + .001) for p in P[::-1]], .0020, "main", 6, (.80, .30))
        for t in (.475, .525):
            i = int(np.searchsorted(c.T, t))
            line(c, [(c.X[i], q * c.W[i] * .55, c.section(i, 1 - .38 * abs(q))[1] + .0026) for q in np.linspace(-1, 1, 9)], .0021, "lace", 6)
        i = int(np.searchsorted(c.T, .50))
        z = c.section(i, 1)[1] + .005
        for sg in (1, -1):
            line(c, [(c.X[i] + .004 * a, sg * (.002 + .017 * math.sin(a)), z + .001 - .003 * (1 - math.cos(a))) for a in np.linspace(0, 2.9, 10)], .0020, "lace", 6)
            line(c, [(c.X[i], sg * .002, z), (c.X[i] + .012, sg * .012, z - .001), (c.X[i] + .022, sg * .020, z - .008)], .0018, "lace", 5)
    shoe("boatshoe", sole=sole, extra=extra, top=(.052, .055, .050, .047, .056, .057, .050, .044, .038, .026), collar=.43, laces=0, apron=True, open_w=.56, width=(.028, .032, .033, .032, .033, .040, .046, .044, .034, .011),
         sole_h=(.021, .021, .020, .018, .017, .017, .017, .017, .017, .018))


def foamrunner():
    """One lump of foam with holes through it."""
    HOLES = [(.62, .58, .055, .13), (.74, .50, .050, .13), (.51, .40, .050, .12), (.64, .26, .045, .09), (.85, .40, .032, .10), (.34, .34, .050, .15), (.17, .40, .040, .13)]

    def mold(t, s, y, z):
        k = sum(hump(t, a, w * 1.25) * hump(s, b, h * 1.25) for a, b, w, h in HOLES)
        r = .0055 * (.5 - min(1, k)) * smooth(0, .1, s)
        q = math.copysign(1, y)
        return y + q * (r + .003 * hump(s, .15, .12)), z + .0035 * hump(s, .9, .12) * math.sin(t * 15)

    def sole(c):
        fat = lambda b: lambda t: b + .003 * math.sin(t * 13 + .5) + .004 * smooth(.25, 0, t)
        toe = lambda a: lambda t: a + TOE(t) * .7 / .032
        stack(c, [(-.004, toe(0), ""), (fat(.003), toe(.07), "outsole"), (fat(.007), toe(.35), "sole"), (fat(.0075), toe(.70), "sole"), (fat(.005), 1.0, "sole"), (.0003, 1.25, "sole")])

    def extra(c):
        for a, b, w, h in HOLES:
            for sg in (1, -1):
                C = at(c, a, b)
                R = [[(C[0], sg * (C[1] + .0002), C[2])] * 14]
                for k in (.55, 1):
                    R.append([(p[0], sg * (p[1] + .0009), p[2]) for p in (at_smooth(c, a + w * .72 * k * math.cos(q), b + h * .72 * k * math.sin(q)) for q in np.linspace(0, 2 * PI, 14, endpoint=False))])
                v, f = loft(np.array(R), caps=False)
                c.parts.append(mesh_object("hole", v, f if sg < 0 else [q[::-1] for q in f], [(.5, .5)] * len(v), mt("inner")))
    shoe("foamrunner", mold=mold, sole=sole, extra=extra, laces=0, apron=True, collar=.42, open_w=.62, top=(.050, .060, .056, .056, .070, .068, .058, .050, .043, .030), width=(.031, .037, .038, .037, .038, .045, .050, .048, .038, .013),
         sole_h=(.034, .034, .032, .030, .029, .028, .028, .028, .029, .031), low=2000)


def at_smooth(c, t, s):
    """Like at(), but between stations instead of snapping to one."""
    i = min(c.N - 2, max(0, int(np.searchsorted(c.T, t)) - 1))
    u = (t - c.T[i]) / (c.T[i + 1] - c.T[i])
    a, b = c.section(i, s * c.reach[i]), c.section(i + 1, s * c.reach[i + 1])
    return float(c.X[i] + (c.X[i + 1] - c.X[i]) * u), a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u


def maryjane():
    def sole(c):
        toe = lambda a: lambda t: a + TOE(t) * .4 / .012
        stack(c, [(-.003, toe(0), ""), (0, toe(.15), "outsole"), (.0012, toe(.5), "outsole"), (.0012, toe(.52), "sole"), (.0010, 1.02, "sole"), (0, 1.3, "sole")])

    def extra(c):
        # strap over the instep with a small buckle on the outer side
        i, L = int(np.searchsorted(c.T, .47)), []
        y0, z0 = c.section(i, c.reach[i])
        A = [(c.X[i] + .004 * math.sin(a), -math.cos(a) * (y0 + .001), z0 - .006 + .026 * math.sin(a)) for a in np.linspace(0, PI, 15)]
        P = np.array(A)
        put(c.parts, loft(ribbon(P - (.0055, 0, 0), P + (.0055, 0, 0), .0028, crown=.0008, out=(float(c.X[i]), 0, z0 - .03))), "main", lambda v: np.c_[np.full(len(v), .47), np.clip(.55 + v[:, 1] * 3, .4, .9)])
        x, y, z = A[1]
        line(c, [(x + dx, y - .002, z + dz) for dx, dz in ((-.008, -.002), (.008, -.002), (.008, .009), (-.008, .009))], .0013, "metal", 5, closed=True)
    shoe("maryjane", sole=sole, extra=extra, laces=0, apron=True, collar=.60, open_w=.52, top=(.050, .052, .046, .040, .038, .038, .040, .037, .032, .020), width=(.026, .030, .031, .029, .029, .035, .040, .037, .027, .008),
         sole_h=(.018, .018, .016, .012, .010, .010, .010, .010, .010, .011), L=.265)


def sandal():
    """Cork footbed and two buckled straps."""
    ps, L = [], .275
    T, X, W, C = plan(34, L, [0, .15, .4, .62, .8, 1], [.036, .040, .040, .050, .053, .048], heel=(.16, 2.2, .5), toe=(.72, 2.3, .5))
    top = lambda t: .031 - .005 * t
    toe = lambda t: .004 * max(0, (t - .78) / .22) ** 2
    slab(ps, around(T, X, W, C), [(-.002, toe, ""), (.0005, lambda t: .003 + toe(t), "outsole"), (.0005, lambda t: .010 + toe(t), "outsole"), (.0003, lambda t: .0101 + toe(t), "sole"), (.0008, lambda t: top(t) - .002, "sole"), (-.0015, top, "sole"), (-.004, lambda t: top(t) + .001, "inner")],
         dish=lambda t, u: -(1 - u * u) * (.007 * math.exp(-((t - .13) / .16) ** 2) + .003))
    f = lambda A: lambda t: float(np.interp(t, T, A))
    w0, c0 = f(W), f(C)
    a = np.linspace(0, PI, 23)
    arc = lambda t, h, k: np.array([((t - .5) * L + k * math.sin(b) ** 1.5, c0(t) - math.copysign(abs(math.cos(b)) ** .72, math.cos(b)) * (w0(t) - .0065), top(t) - .010 + (h + .010) * math.sin(b) ** .78) for b in a])
    uv = lambda v: np.c_[v[:, 0] / L + .5, np.arctan2(np.maximum(0, v[:, 2] - .018), np.abs(v[:, 1])) / (PI / 2)]
    for t0, t1, h0, h1 in ((.40, .54, .062, .055), (.61, .76, .050, .042)):
        A, B = arc(t0, h0, -.003), arc(t1, h1, .004)
        put(ps, loft(ribbon(A, B, .0042, crown=.0015, nu=7, out=(.02, 0, 0))), "main", uv)
        # buckle and the free end of the strap, towards the outside of the foot
        M = (A + B) / 2
        for j in (5,):
            p, q = M[j], M[j + 2]
            d = (q - p) / np.linalg.norm(q - p)
            n = np.cross(d, (1, 0, 0))
            n = n * (1 if n[2] > 0 else -1)
            h = float(np.linalg.norm(B[j] - A[j])) * .36
            o = p + n * .0046
            v, fc = tube([tuple(o + np.array((sx * h, 0, 0)) + d * sz * .0075) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))], .0017, 6, True)
            put(ps, (v, fc), "metal")
            v, fc = tube([tuple(o - d * .0075 + n * .0008), tuple(o + d * .0075 + n * .0008)], .0013, 5)
            put(ps, (v, fc), "metal")
    pair(ps, "sandal", 2400, gap=.060)


def trailsandal():
    """Closed-toe river sandal: bumper, crossed webbing and a heel sling."""
    ps, L = [], .285
    T, X, W, C = plan(34, L, [0, .15, .4, .62, .8, 1], [.036, .040, .039, .049, .052, .047], heel=(.16, 2.2, .5), toe=(.74, 2.3, .5))
    toe = lambda t: .008 * max(0, (t - .74) / .26) ** 2
    f = lambda A: lambda t: float(np.interp(t, T, A))
    w0, c0 = f(W), f(C)
    slab(ps, around(T, X, W, C), [(-.003, toe, ""), (.001, lambda t: .003 + toe(t), "outsole"), (.002, lambda t: .010 + toe(t), "outsole"), (.002, lambda t: .0101 + toe(t), "sole"), (.003, lambda t: .024 + toe(t) * .8, "sole"), (0, lambda t: .029 + toe(t) * .7, "sole")],
         dish=lambda t, u: -(1 - u * u) * .004)
    a = np.linspace(0, PI, 23)
    arc = lambda t, h, k=0., lean=0.: np.array([((t - .5) * L + k * math.sin(b) ** 1.5 + lean * math.cos(b), c0(t) - math.copysign(abs(math.cos(b)) ** .72, math.cos(b)) * (w0(t) - .003), .018 + h * math.sin(b) ** .85) for b in a])
    uv = lambda v: np.c_[v[:, 0] / L + .5, np.arctan2(np.maximum(0, v[:, 2] - .018), np.abs(v[:, 1])) / (PI / 2)]
    for t0, t1, h0, h1, l0, l1 in ((.22, .33, .078, .074, .010, -.006), (.38, .48, .070, .064, -.012, .010), (.53, .63, .058, .052, .010, -.008), (.66, .75, .048, .042, -.006, .004)):
        put(ps, loft(ribbon(arc(t0, h0, 0, l0), arc(t1, h1, 0, l1), .0042, crown=.0014, nu=7, out=(.02, 0, 0))), "main", uv)
    # sling behind the heel
    q = np.linspace(-1, 1, 21)
    ring = lambda z, d: np.array([(-.5 * L + .066 * abs(k) ** 1.7 - d + .004, c0(.1) + k * (w0(.2) + .001) * (1 if abs(k) > .9 else (1 - (1 - abs(k)) ** 2.2) ** .5 if k else 0), z + .010 * abs(k)) for k in q])
    put(ps, loft(ribbon(ring(.050, 0), ring(.066, -.003), .0045, crown=.001, nu=7, out=(0, 0, .055))), "main", uv)
    for sg in (0, 1):
        A = arc(.20, .0)[0 if sg else -1]
        e = ring(.058, 0)[0 if sg else -1]
        put(ps, tube([(A[0], A[1], .020), ((A[0] + e[0]) / 2, (A[1] + e[1]) / 2, .040), tuple(e)], .0042, 7), "trim")
    # rubber bumper over the toes
    R = np.array([[((t - .5) * L, c0(t) - math.copysign(abs(math.cos(b)) ** .72, math.cos(b)) * (w0(t) + .0025), .014 + toe(t) * .7 + h * math.sin(b) ** .8) for b in a] for t, h in ((.755, .040), (.80, .040), (.86, .037), (.91, .032), (.95, .026), (.98, .018), (.996, .008))])
    v, fc = loft(R, wrap=False, caps=False)
    put(ps, (v, fc), "outsole", ref=(.08, 0, .01))
    put(ps, (v * np.array([.985, .95, .95]), fc), "inner", ref=(.08, 0, .2))
    # bungee and toggle
    line(SimpleNamespace(parts=ps), [((t - .5) * L, c0(t) + sg * .012, z) for t, sg, z in ((.70, 1, .066), (.60, -1, .073), (.50, 1, .080), (.42, -1, .087), (.33, 0, .096))], .0018, "lace", 6)
    put(ps, tube([(-.052, 0, .097), (-.036, 0, .092)], .006, 8), "trim")
    pair(ps, "trailsandal", 2400, gap=.060)


def ballet():
    """Ballet flat: a thin sole, a deep round opening and a small bow on the edge."""
    def sole(c):
        stack(c, [(-.004, lambda t: TOE(t) * .3 / .009, ""), (.0006, .12, "outsole"), (.0012, .62, "outsole"), (.0008, 1.0, "sole"), (0, 1.2, "sole")])

    def extra(c):
        i = int(np.searchsorted(c.T, c.collar + .045))
        x, z = float(c.X[i]), float(c.S[i] + c.H[i]) + .002
        for sg in (1, -1):
            line(c, [(x + .009 * math.sin(a), sg * (.002 + .008 * (1 - math.cos(a))), z + .0022 * math.sin(a / 2)) for a in np.linspace(0, 2 * PI, 15)], .0017, "trim", 6)
            line(c, [(x, sg * .001, z), (x + .012, sg * .006, z - .001), (x + .022, sg * .009, z - .003)], .0016, "trim", 6)
        line(c, [(x - .003, 0, z), (x + .003, 0, z + .001)], .0036, "trim", 7)
    shoe("ballet", sole=sole, extra=extra, top=(.046, .050, .044, .037, .033, .032, .034, .036, .032, .022), collar=.64, laces=0, apron=True, open_w=.62, flare=.001,
         sole_h=(.010, .010, .009, .008, .008, .008, .008, .008, .008, .009), width=(.027, .031, .031, .029, .029, .035, .041, .039, .030, .010))


def toeshoe():
    """Barefoot shoe with a pocket for every toe."""
    def sole(c):
        stack(c, [(-.003, lambda t: TOE(t) * .2 / .007, ""), (.0008, .15, "outsole"), (.0016, .75, "outsole"), (.0012, 1.05, "outsole"), (0, 1.3, "outsole")])

    def extra(c):
        x0 = float(np.interp(.84, c.T, c.X))
        # big toe on the inner side (-y here), then four smaller ones curling back
        for y, r, ln, h in ((-.0285, .0125, .066, .016), (-.0095, .0094, .064, .0145), (.0065, .0088, .057, .014), (.0210, .0083, .048, .0135), (.0345, .0078, .037, .013)):
            R = []
            for k, a in enumerate(np.linspace(0, 1, 11)):
                w = r * (1 if a < .72 else math.sqrt(max(.0, 1 - ((a - .72) / .28) ** 2)) * .999 + .001)
                x = x0 - .012 + (ln + .013) * a
                cz = h - .0015 * a
                R.append([(x, y * (1 + .06 * a) + w * math.cos(q), cz + w * .92 * math.sin(q)) for q in np.linspace(0, 2 * PI, 23)[:-1]])
            v, f = loft(np.array(R))
            v = np.array(v)
            v[:, 2] = np.maximum(v[:, 2], .0035)
            put(c.parts, (v, f), "main", lambda q: np.c_[np.clip(.80 + (q[:, 0] - x0) * 2.4, 0, .99), np.clip((q[:, 2] - .004) / .024, 0, 1)])
            # rubber cap under and over the tip
            P = np.array(R[6:])
            P = np.concatenate([P * 1.0], 0)
            mid = P.mean(1, keepdims=True)
            P = mid + (P - mid) * 1.07
            P[:, :, 2] = np.clip(P[:, :, 2], .001, h)
            put(c.parts, loft(P), "outsole")
        # strap over the instep
        A, B = [], []
        for t, out in ((.40, A), (.50, B)):
            i = int(np.searchsorted(c.T, t))
            for a in np.linspace(.35, PI - .35, 15):
                out.append((float(c.X[i]), (c.W[i] + .0015) * math.copysign(abs(math.cos(a)) ** .72, math.cos(a)), float(c.S[i]) + (c.H[i] + .0015) * math.sin(a) ** .82))
        put(c.parts, loft(ribbon(np.array(A), np.array(B), .003, crown=.001, nu=5, out=(0, 0, 0))), "trim")
    shoe("toeshoe", sole=sole, extra=extra, mirror=True, L=.235, top=(.058, .062, .056, .048, .046, .044, .038, .032, .028, .022), collar=.34, laces=0, apron=True, open_w=.64, flare=.001,
         sole_h=(.008, .008, .008, .007, .007, .007, .007, .007, .007, .007), width=(.028, .032, .032, .031, .032, .037, .043, .045, .042, .030))


ALL = [ballet, toeshoe, boot, trailsandal, airmax, shox, foamposite, pods, cushion, slim, platform, wallabee, sheepskin, chelsea, boatshoe, foamrunner, maryjane, sandal]

if __name__ == "__main__":
    cli(ALL, __file__)
