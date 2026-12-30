"""The second batch of garments: outerwear, knits, sportswear, overalls and more bottoms.
Same pattern pieces, cloth solver and part names as garments.py.

  python tools/blender/garments_more.py [name ...]
"""
import bpy  # noqa: F401  (must come before mathutils)

from garments import *  # noqa
from garments import cli


# ---------- shared pieces ----------
def offset(pts, w):
    """Parallel line to the right of the walking direction."""
    p = np.asarray(pts, float)
    t = np.gradient(p, axis=0)
    t /= np.linalg.norm(t, axis=1, keepdims=True)
    return p + np.c_[t[:, 1], -t[:, 0]] * w


def vband(neck, w, sh, end=None, lip=.004, tip=9.0):
    """Trim along a V neck: mitred at the point, cut along the shoulder seam, wrapped over the raw edge.
    tip: longest the point may get, in band widths."""
    n = resample(neck, .012)
    o = offset(n, w)
    a, b = o[0], o[1]
    apex = np.array([0, a[1] - (b[1] - a[1]) / (b[0] - a[0]) * a[0]])
    apex[1] = max(apex[1], n[0, 1] - w * tip)
    i = offset(n, -lip)
    a, b = i[0], i[1]
    i = i[i[:, 0] > .001]
    i = np.vstack([[0, a[1] - (b[1] - a[1]) / (b[0] - a[0]) * a[0]], i])
    d = np.array(sh, float) - n[-1]
    o[-1] = n[-1] + d / np.linalg.norm(d) * (end or w * 1.12)
    right = np.vstack([i, o[::-1]])
    left = right[1:] * [-1, 1]
    return np.vstack([right, [apex], left[::-1][:-1]])


def uband(g, neck, w, sh, off=.0035, lip=.003, back=False):
    """Trim along a rounded neck, without the point a sharp offset leaves at the centre."""
    n = resample(neck, .008)
    f = np.vstack([n[::-1] * [-1, 1], n[1:]])
    for _ in range(12):
        f[1:-1] = f[1:-1] * .5 + .25 * (f[2:] + f[:-2])
    k = np.clip(np.minimum(np.arange(len(f)), np.arange(len(f))[::-1]) / 3, 0, 1)[:, None]
    pg = np.vstack([f + (offset(f, -lip) - f) * k, offset(f, w)[::-1]])
    g.patch("neckrib", pg, off, back=back, step=.008, roll=False, lift=ease(neck[-1][0], sh, off))


def ease(nw, sh, off, pit=None, reach=.024):
    """A patch lift that lays a trim flat where it runs into the shoulder seam (or the armpit)."""
    A, B = np.array([nw, 0.0]), np.array(sh, float)

    def lift(q):
        p = np.array([[abs(q[0]), q[1]]])
        d = seg_dist(p, A, B)[0]
        if pit:
            d = min(d, math.dist(p[0], pit))
        return -(off - .0006) * max(0, 1 - d / reach) ** .8

    return lift


def arm(g, sh, armhole, pit, w, name="neckrib", off=.0035, lip=.003):
    """Trim round both armholes, front and back."""
    c = resample(curve(sh, *armhole, pit), .008)
    d = np.minimum(np.arange(len(c)), np.arange(len(c))[::-1]) / 3
    k = np.clip(d, 0, 1)[:, None]
    o = c + (offset(c, -lip) - c) * k
    i = offset(c, w)
    # both ends finish on the seams
    t, u = np.array(sh) - np.array([.09, 0]), np.array([-.10, -1.0])
    i[0], i[-1] = c[0] - t / np.linalg.norm(t) * w, c[-1] + u / np.linalg.norm(u) * w
    pg = np.vstack([o, i[::-1]])
    lift = ease(.09, sh, off, pit)
    for bk in (False, True):
        for s in (1, -1):
            g.patch(name, (pg * [s, 1])[::s], off, back=bk, step=.008, roll=False, lift=lift)


def teeth(g, pts, r=.0026, lift=.003, back=False):
    """A metal zip chain along flat points."""
    g.cord([(*q, lift) for q in resample(pts, .018)], r, back=back, mat="metal", sides=5)


def piping(g, r=.006, name="hemband", w=.010):
    """A round binding sewn over the raw armhole edges."""
    for s in (1, -1):
        path = {}
        for sd in (-1, 1):
            i = g.sel(lambda p, l, z: l == "cuff" and z == sd and p[0] * s > 0)
            i.sort(key=lambda k: -g.flat[k][1])
            low = g.flat[i[-1]]
            i.append(min(g.sel(lambda p, l, z: z == 0 and p[0] * s > 0), key=lambda k: math.dist(g.flat[k], low)))
            X = g.x[i].copy()
            for _ in range(3):
                X[1:-1] = X[1:-1] * .5 + .25 * (X[2:] + X[:-2])
            path[sd] = [X, g.flat[i]]
        path[-1][0][0] = path[1][0][0] = (path[-1][0][0] + path[1][0][0]) / 2
        for sd, (X, U) in path.items():
            v, f = tube([tuple(q) for q in X], r, 8)
            tri = np.array([(q[0], q[j], q[j + 1]) for q in f for j in range(1, len(q) - 1)])
            fl = np.repeat(U, 8, 0) - np.c_[np.tile(np.linspace(0, w, 8), len(U)) * s, np.zeros(len(v))]
            g.extra.append((np.array(v), tri, fl, sd > 0, "fabric"))
            pg = np.vstack([U + [s * .003, 0], (U - [s * w * 1.1, 0])[::-1]])
            g.parts.setdefault(("b_" if sd > 0 else "") + name, []).append([[round(float(a), 4) for a in q] for q in pg])


def slider(g, p, a=0.0, off=.010, n=.032):
    """Zip pull hanging at p, turned by a."""
    c, s = math.cos(a), math.sin(a)
    q = [(-.0045, .006), (.0045, .006), (.0038, -n), (-.0038, -n)]
    g.patch("pull", [(p[0] + x * c - y * s, p[1] + x * s + y * c) for x, y in q], off, mat="metal", step=.02, roll=False)


def strip(a, b, w):
    """A straight strip from a to b."""
    a, b = np.array(a, float), np.array(b, float)
    t = (b - a) / np.linalg.norm(b - a)
    n = np.array([t[1], -t[0]]) * w / 2
    return [tuple(q) for q in (a + n, b + n, b - n, a - n)]


def zippocket(g, a, b, w=.016, pull=True, name="welt"):
    g.patch(name, strip(a, b, w), .004)
    teeth(g, [a, b], .0022, .0035)
    if pull:
        slider(g, a, off=.010, n=.024)


def quilt(g, sp, amp=.024, edge=()):
    """Horizontal down baffles."""
    d = [(amp * abs(math.sin(math.pi * p[1] / sp)) ** .55 - .004) * (.25 if s == 0 or l in edge else 1) for p, l, s in zip(g.flat, g.lab, g.side)]
    g.x = g.x + g.n * np.array(d)[:, None]
    g.n = normals(g.x, g.F)


def wire(g, p, pts, r=.0024, off=.010, back=False):
    """A stiff bent-wire ring (buckle) lying on the cloth at p. pts are relative to p."""
    c, n = g.surf(np.array(p), back, off)
    n = np.array([n[0] * .4, n[1], n[2] * .4])
    n /= np.linalg.norm(n)
    x = np.cross(n, [0, 0, 1.0]) * (-1 if n[1] < 0 else 1) * -1
    x /= np.linalg.norm(x)
    x *= np.sign(x[0])
    z = np.cross(x, n)
    z *= np.sign(z[2])
    path = [tuple(c + x * a + z * b) for a, b in pts]
    v, f = tube(path, r, 6, closed=True)
    tri = [(q[0], q[i], q[i + 1]) for q in f for i in range(1, len(q) - 1)]
    g.extra.append((np.array(v), np.array(tri), np.tile(p, (len(v), 1)), back, "metal"))


def collarzip(g, h, thick, flare, puff=0.0):
    """Carry the zip up the front of a stand-up collar."""
    k = min((i for i, (l, s) in enumerate(zip(g.lab, g.side)) if l == "neck" and s == -1), key=lambda i: abs(g.flat[i][0]))
    x = g.x[k]
    path = [(0, x[1] - thick * o - flare * max(0, z) * .6 - .0015, x[2] + z) for o, z in ((1.0, -.004), (1.2 + puff, h * .3), (1.2 + puff, h * .7), (1, h * .93))]
    v, f = tube(path, .0028, 5)
    tri = [(q[0], q[i], q[i + 1]) for q in f for i in range(1, len(q) - 1)]
    g.extra.append((np.array(v), np.array(tri), np.tile((0, 0), (len(v), 1)), False, "metal"))


def mirror(f):
    for s in (-1, 1):
        f(s)


def line(g, name, a, b, back=False):
    """A sewn edge that is only drawn, by the painter."""
    g.parts.setdefault(("b_" if back else "") + name, []).append([[round(x, 4), round(y, 4)] for x, y in strip(a, b, .0006)])


def sided(s, pts):
    """Mirror a polygon for s = -1 and keep its winding."""
    return [(s * x, y) for x, y in pts][::s]


# ---------- jackets ----------
def vest():
    sh, ah, pit = (.205, -.045), [(.200, -.13), (.222, -.225)], (.272, -.285)
    g = top("vest", nw=.088, nf=.05, sh=sh, armhole=ah, pit=pit, hem=(.268, -.66), sleeves=False, rib=0, seed=41, depth=.09, stiff=.8, puff=7, hang=.19)
    quilt(g, .083, edge=("cuff",))
    piping(g)
    g.stand(.058, .012, puff=.5)
    g.patch("zip", [(-.011, -.052), (.011, -.052), (.011, -.655), (-.011, -.655)], .006)
    teeth(g, [(0, -.052), (0, -.65)], .0028)
    collarzip(g, .058, .012, .10, .5)
    slider(g, (0, -.075), off=.012)
    mirror(lambda s: g.patch("welt", sided(s, [(.125, -.42), (.145, -.415), (.172, -.535), (.152, -.54)]), .005, lift=lambda q: .024 * (1 - abs(math.sin(math.pi * q[1] / .083)) ** .55)))
    g.info["sp"] = .083
    g.build(low_tris=1900)


def moto():
    g = top("moto", nw=.088, nf=.21, sh=(.245, -.055), co=(.43, -.575), ci=(.34, -.605), pit=(.288, -.275), hem=(.262, -.60), rib=0, seed=43, depth=.06, stiff=.8, puff=1.8)
    # the front closes on a slant, well off centre at the hem
    a, b = (.030, -.285), (-.075, -.598)
    g.patch("zip", strip(a, b, .024), .004)
    teeth(g, [a, b], .0030, .004)
    slider(g, a, -.32, .012, .036)
    lap = [(.002, -.20), (.050, -.105), (.086, -.004), (.112, -.055), (.098, -.108), (.165, -.150), (.128, -.215), (.036, -.292), (.022, -.285)]
    lapl = [(.002, -.20), (.050, -.105), (.086, -.004), (.112, -.055), (.098, -.108), (.165, -.150), (.122, -.225), (-.020, -.300), (-.030, -.285)]
    g.patch("lapel", lap, .008, lift=lambda q: .005)
    g.patch("lapel", [(-x, y) for x, y in lapl][::-1], .008, lift=lambda q: .006)
    teeth(g, [(.163, -.156), (.128, -.215), (.040, -.290)], .0024, .013)
    teeth(g, [(-.163, -.156), (-.122, -.225), (.018, -.299)], .0024, .014)
    col = [(.056, .031), (.092, .016), (.120, -.022), (.140, -.088), (.098, -.108), (.084, -.040)]
    mirror(lambda s: g.patch("lapel", sided(s, col), .013, lift=lambda q: .005))
    bk = [(0, .033), (.056, .031), (.092, .016), (.120, -.022), (.07, -.052), (0, -.060)]
    g.patch("lapel", bk + [(-x, y) for x, y in bk[::-1][1:-1]], .005, back=True, lift=lambda q: .008)
    for s in (-1, 1):
        g.button((s * .150, -.153), .0055, off=.016)
        g.button((s * .128, -.080), .005, off=.021)
        # shoulder straps
        g.patch("flap", sided(s, [(.135, -.028), (.228, -.058), (.226, -.088), (.137, -.056), (.126, -.040)]), .007)
        g.button((s * .143, -.044), .005, off=.012)
        # hand pockets and cuff zips
        zippocket(g, (s * .165, -.385), (s * .118, -.490))
        teeth(g, [(s * .366, -.578), (s * .354, -.495)], .0022, .003)
    zippocket(g, (.195, -.262), (.105, -.312))
    # belt with its loops and buckle
    y0, y1 = -.548, -.588
    for bk_ in (False, True):
        g.patch("belt", [(-.258, y0), (.258, y0), (.259, y1), (-.259, y1)], .009, back=bk_)
        for x in (-.17, .17):
            g.patch("loop", rect(x, (y0 + y1) / 2, .016, .054), .014, back=bk_, step=.01)
    bx = .055
    ym = (y0 + y1) / 2
    wire(g, (bx, ym), [(-.018, .021), (.018, .021), (.018, -.021), (-.018, -.021)], .0030, .014)
    wire(g, (bx, ym), [(-.018, .0012), (.021, .0012), (.021, -.0012), (-.018, -.0012)], .0018, .016)
    for k in (.10, .125):
        g.button((k, (y0 + y1) / 2), .003, off=.012)
    g.build(low_tris=1200)


def blazer():
    hemF = curve((.283, -.725), (.17, -.735), (.075, -.728), (.030, -.700), (.008, -.640)) + [(0, -.625)]
    g = top("blazer", nw=.086, nf=.36, sh=(.248, -.052), co=(.428, -.60), ci=(.345, -.628), pit=(.284, -.275), waist=(.264, -.46), hem=(.283, -.725), hemF=hemF, rib=0, seed=44, depth=.06, stiff=.75, puff=1.3)
    line(g, "front", (-.008, -.392), (-.008, -.655))
    lap = [(.001, -.352), (.044, -.185), (.070, -.070), (.150, -.115), (.146, -.150), (.105, -.260), (.030, -.365), (-.008, -.394)]
    lapr = [(.001, -.352), (.044, -.185), (.070, -.070), (.150, -.115), (.146, -.150), (.105, -.260), (.030, -.365), (.010, -.380)]
    col = [(.056, .031), (.090, .016), (.116, -.018), (.124, -.076), (.070, -.070), (.080, -.030)]
    for s in (-1, 1):
        g.patch("lapel", sided(s, lap if s > 0 else lapr), .012 if s > 0 else .008, lift=lambda q: .006)
        g.patch("lapel", sided(s, col), .015, lift=lambda q: .006)
        g.patch("flap", sided(s, [(.090, -.500), (.232, -.492), (.232, -.540), (.224, -.549), (.098, -.557), (.090, -.549)]), .010)
        for y in (-.545, -.563, -.581):
            g.button((s * (.352 - (y + .545) * .1), y), .005, mat="button")
    bk = [(0, .033), (.056, .031), (.090, .016), (.116, -.018), (.07, -.050), (0, -.058)]
    g.patch("lapel", bk + [(-x, y) for x, y in bk[::-1][1:-1]], .005, back=True, lift=lambda q: .008)
    g.patch("welt", [(.128, -.266), (.212, -.256), (.212, -.282), (.128, -.292)], .009)
    for y in (-.405, -.505):
        g.button((.002, y), .0095, mat="button", off=.008)
    line(g, "front", (0, -.50), (0, -.722), True)
    g.build(low_tris=1100)


def fur(g, r=.021, seed=3):
    """Fluffy trim round the face opening of a hood."""
    rng = np.random.default_rng(seed)
    i = [k for k, l in enumerate(g.lab) if l == "hole"]
    c = np.array([0, .07])
    ang = {k: math.atan2(g.flat[k][0] - c[0], g.flat[k][1] - c[1]) for k in i}  # 0 at the top
    i = sorted((k for k in i if g.flat[k][1] > -.045), key=lambda k: ang[k])
    X, U = g.x[i], g.flat[i]
    for _ in range(3):
        X[1:-1] = X[1:-1] * .5 + .25 * (X[2:] + X[:-2])
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(X, axis=0), axis=1))]
    n, sides = 66, 10
    t = np.linspace(0, d[-1], n)
    X = np.c_[[np.interp(t, d, X[:, a]) for a in range(3)]].T
    U = np.c_[[np.interp(t, d, U[:, a]) for a in range(2)]].T
    X[:, 1] -= .006
    half = rng.uniform(.70, 1.28, (n, sides))
    half = (half + half[::-1]) / 2 * .4 + half * .6
    end = np.clip(np.minimum(np.arange(n), np.arange(n)[::-1]) / 4, .35, 1) ** .7
    v, f = tube([tuple(q) for q in X], r, sides)
    V = np.array(v).reshape(n, sides, 3)
    V = X[:, None] + (V - X[:, None]) * (half * end[:, None])[..., None]
    # the tufts lean every way
    V += rng.normal(0, .0022, V.shape)
    into = c + (U - c) * .74
    k = (1 - np.abs(np.linspace(-1, 1, sides + 1))[:sides])[None, :, None]
    F_ = U[:, None] * (1 - k * .9 - .05) + into[:, None] * (k * .9 + .05)
    tri = np.array([(q[0], q[j], q[j + 1]) for q in f for j in range(1, len(q) - 1)])
    V = V.reshape(-1, 3)
    if (np.einsum("ij,ij->i", normals(V, tri), V - np.repeat(X, sides, 0))).mean() < 0:
        tri = tri[:, ::-1]
    g.extra.append((V, tri, F_.reshape(-1, 2), False, "fabric"))
    ring = np.vstack([U, (c + (U - c) * .70)[::-1]])
    g.parts["fur"] = [[[round(float(a), 4) for a in q] for q in ring]]


def parka():
    g = top("parka", sh=(.262, -.06), co=(.468, -.582), ci=(.348, -.626), pit=(.308, -.30), hem=(.318, -.90), hood=True, seed=45, depth=.075, stiff=.65, puff=2.2, step=.0195)
    fur(g)
    g.patch("placket", [(-.030, -.100), (.030, -.100), (.030, -.892), (-.030, -.892)], .007)
    for y in np.linspace(-.15, -.84, 7):
        g.button((0, y), .0075, off=.013)
    for s in (-1, 1):
        for y, w, h, fl in ((-.345, .135, .150, .048), (-.690, .185, .215, .062)):
            cx = .152 if h < .2 else .170
            g.patch("pocket", rect(s * cx, y, w, h, .012), .011)
            t = y + h / 2 + .010
            q = [(cx - w / 2 - .004, t), (cx + w / 2 + .004, t), (cx + w / 2 + .004, t - fl + .010), (cx, t - fl - .006), (cx - w / 2 - .004, t - fl + .010)]
            g.patch("flap", sided(s, q), .018)
            g.button((s * cx, t - fl + .010), .0068, off=.024)
        g.cord([(s * .040, -.115, .006), (s * .050, -.17, .007), (s * .054, -.25, .005)], .0032)
    belt = [(-.302, -.500), (.302, -.500), (.303, -.522), (-.303, -.522)]
    g.patch("belt", belt, .005, back=True)
    g.build(low_tris=1900)


def trackjacket():
    g = top("trackjacket", nw=.086, nf=.060, sh=(.248, -.055), co=(.442, -.575), ci=(.357, -.610), pit=(.293, -.275), hem=(.272, -.68), rib=0, seed=46, depth=.055, stiff=.45, puff=1.4)
    g.stand(.056, .0050, .06)
    g.patch("zip", [(-.011, -.060), (.011, -.060), (.011, -.676), (-.011, -.676)], .004)
    teeth(g, [(0, -.060), (0, -.672)])
    collarzip(g, .056, .0050, .06)
    slider(g, (0, -.085))
    mirror(lambda s: zippocket(g, (s * .135, -.425), (s * .182, -.555), .020, False))
    g.build(low_tris=700)


def ma1():
    """Flight jacket: knit collar, big zip with a storm flap, slanted snap pockets, a pen pocket on the arm."""
    g = top("ma1", nw=.088, nf=.066, sh=(.258, -.058), co=(.445, -.572), ci=(.352, -.606), pit=(.302, -.282), hem=(.264, -.655), rib=0, seed=61, depth=.062, stiff=.62, puff=2.2, waist=(.292, -.55))
    g.stand(.036, .0050, .05)
    g.patch("zip", [(-.013, -.066), (.013, -.066), (.013, -.652), (-.013, -.652)], .004)
    teeth(g, [(0, -.066), (0, -.648)], r=.0032)
    slider(g, (0, -.098), n=.044)
    for s in (-1, 1):
        g.patch("welt", [(s * .105, -.405), (s * .150, -.390), (s * .190, -.520), (s * .145, -.535)][::s], .006)
        g.button((s * .160, -.520), .0055, off=.011)
    g.build(low_tris=800)


def balmacaan():
    """Single-breasted raincoat: turn-down collar, hidden buttons, slash pockets."""
    g = top("balmacaan", nw=.080, nf=.066, sh=(.236, -.062), co=(.428, -.615), ci=(.340, -.645), pit=(.292, -.290), hem=(.332, -1.04), rib=0, seed=62, depth=.065, stiff=.55, puff=1.3, wave=.016)
    placket(g, -.075, -1.03, .024)
    collar(g, .080, .066, spread=.085, drop=.078)
    g.button((0, -.112), .0095)
    for y in (-.27, -.43, -.59, -.75):
        line(g, "front", (-.018, y), (.018, y))
    for s in (-1, 1):
        g.patch("welt", [(s * .118, -.52), (s * .150, -.512), (s * .196, -.672), (s * .164, -.680)][::s], .006)
    g.build(low_tris=800)


# ---------- knits and pullovers ----------
def cardigan():
    nf, sh = .27, (.243, -.055)
    g = top("cardigan", nw=.086, nf=nf, sh=sh, co=(.445, -.575), ci=(.358, -.612), pit=(.295, -.285), hem=(.282, -.70), rib=0, seed=47, depth=.06, stiff=.35, puff=1.0)
    w = .019
    g.patch("placket", [(-w, -nf - .012), (w, -nf - .012), (w, -.697), (-w, -.697)], .004)
    g.patch("neckrib", vband(g.info["neckF"], .024, sh), .006, step=.008, roll=False, lift=ease(.086, sh, .006))
    g.patch("neckrib", band(g.info["neckB"], .024), .0045, back=True, step=.010)
    for y in np.linspace(-nf - .045, -.675, 6):
        g.button((0, y), .0080, mat="button", off=.0075)
    for s in (-1, 1):
        g.patch("pocket", rect(s * .150, -.545, .132, .135, .006), .006)
        g.patch("hemband", rect(s * .150, -.489, .138, .026), .010)
    g.build(low_tris=950)


def turtleneck():
    g = top("turtleneck", nw=.084, nf=.042, sh=(.238, -.052), co=(.425, -.585), ci=(.345, -.612), pit=(.278, -.268), hem=(.268, -.69), rib=0, seed=48, depth=.055, stiff=.4, puff=1.0)
    h = .088
    # the tube goes up and folds back down over itself
    g.stand(h, .0050, .02, prof=[(0, -.012), (.5, .0), (.8, .010), (2.2, .006), (3.0, .012), (3.1, h * .35), (2.8, h * .75), (2.1, h * .95), (.9, h), (-.3, h * .95), (-.9, h * .8), (-.9, h * .3), (-.6, -.01)])
    g.build(low_tris=700)


def quarterzip():
    g = top("quarterzip", nw=.088, nf=.062, sh=(.255, -.056), co=(.450, -.575), ci=(.360, -.612), pit=(.300, -.280), hem=(.288, -.69), rib=0, seed=49, depth=.065, stiff=.5, puff=1.8)
    g.stand(.064, .0080, .10)
    g.patch("placket", [(-.020, -.060), (.020, -.060), (.020, -.265), (-.020, -.265)], .005)
    teeth(g, [(0, -.062), (0, -.250)], .0030, .004)
    collarzip(g, .064, .0080, .10)
    slider(g, (0, -.110), off=.012, n=.038)
    g.build(low_tris=700)


def sweatervest():
    nf, sh, ah, pit = .22, (.198, -.042), [(.186, -.13), (.200, -.215)], (.262, -.295)
    g = top("sweatervest", nw=.086, nf=nf, sh=sh, armhole=ah, pit=pit, hem=(.252, -.63), sleeves=False, rib=0, seed=50, depth=.055, stiff=.4, puff=1.0, hang=.18)
    g.patch("neckrib", vband(g.info["neckF"], .022, sh), .005, step=.008, roll=False, lift=ease(.086, sh, .005))
    g.patch("neckrib", band(g.info["neckB"], .022), .004, back=True, step=.010)
    arm(g, sh, ah, pit, .020, off=.004)
    g.build(low_tris=850)


# ---------- sport ----------
def jersey():
    sh = (.292, -.060)
    g = top("jersey", nw=.090, nf=.070, nb=.024, sh=sh, co=(.468, -.300), ci=(.348, -.415), pit=(.318, -.310), hem=(.306, -.78), rib=0, seed=51, depth=.055, stiff=.3, hang=.21)
    # V trim over a filled-in insert
    v = curve((0, -.135), (.045, -.072), (.090, -.002))
    g.patch("neckrib", vband(v, .018, sh), .0045, step=.008, roll=False, lift=ease(.090, sh, .0045))
    g.patch("neckrib", band(g.info["neckB"], .018), .003, back=True, step=.008)
    ins = [(max(0, x), y) for x, y in offset(resample(v, .012), -.0075)[:-1]]
    nk = [tuple(q) for q in resample(g.info["neckF"], .012)[:-1]]
    g.parts["insert"] = [[[round(float(x), 4), round(float(y), 4)] for x, y in ins + nk[::-1] + [(-x, y) for x, y in nk[1:]] + [(-x, y) for x, y in ins[::-1]]]]
    g.build(low_tris=720)


def hoops():
    sh, ah, pit = (.142, -.018), [(.150, -.11), (.176, -.225)], (.258, -.335)
    g = top("hoops", nw=.086, neck=curve((0, -.158), (.046, -.086), (.086, 0)), nb=.045, sh=sh, armhole=ah, pit=pit, hem=(.268, -.77), sleeves=False, rib=0, seed=52, hang=.14, depth=.045, stiff=.25, wave=.006, g=1.4, iters=8)
    g.patch("neckrib", vband(g.info["neckF"], .015, sh, lip=.003, tip=1.25), .0035, step=.008, roll=False, lift=ease(.086, sh, .0035))
    uband(g, g.info["neckB"], .015, sh, back=True)
    arm(g, sh, ah, pit, .015, off=.003)
    g.build(low_tris=560)


# ---------- womens ----------
def strapped(g, pts, r=.0030):
    """Spaghetti straps in the garment's own cloth, sitting on the ends of the hanger."""
    for s in (-1, 1):
        (xf, yf), (xb, yb) = pts
        a, b = g.surf((s * xf, yf), False, .001)[0], g.surf((s * xb, yb), True, .001)[0]
        t = np.array([s * .078, 0, -.0285])
        mid = lambda p, q, k, bow: tuple(p * (1 - k) + q * k + np.array([0, bow, 0]))
        path = [tuple(a + [0, 0, -.004]), tuple(a), mid(a, t, .5, -.004), tuple(t + [0, -.007, -.004]), tuple(t), tuple(t + [0, .007, -.004]), mid(b, t, .5, .004), tuple(b), tuple(b + [0, 0, -.004])]
        v, f = tube(path, r, 6)
        v = np.array(v)
        tri = np.array([(q[0], q[i], q[i + 1]) for q in f for i in range(1, len(q) - 1)])
        fl = np.c_[s * (xf + (np.tile(np.arange(6), len(path)) - 2.5) * .001), np.minimum(v[:, 2], 0)]
        g.extra.append((v, tri, fl, False, "fabric"))
        g.parts.setdefault("strap", []).append([[s * (xf - .006), yf], [s * (xf + .006), yf], [s * (xf + .006), .0], [s * (xf - .006), .0]])


def cami():
    pit = (.170, -.215)
    nF = curve((0, -.165), (.040, -.158), (.080, -.128))
    nB = curve((0, -.185), (.040, -.183), (.080, -.172))
    aF, aB = curve((.080, -.128), (.112, -.178), pit), curve((.080, -.172), (.120, -.198), pit)
    side = curve(pit, (.158, -.33), (.182, -.475))
    hemline = curve((.182, -.475), (.09, -.482), (0, -.484))
    g = Garment("cami", [("neck", nF), ("cuff", aF), ("seam", side), ("hem", hemline)], [("neck", nB), ("cuff", aB), ("seam", side), ("hem", hemline)], seed=53)
    pins = g.sel(lambda p, l, s: l == "neck" or (l == "cuff" and abs(p[0]) < .10))
    g.simulate(pins, [(g.flat[i][0] * .97, g.side[i] * (.020 + .014 * (1 - (abs(g.flat[i][0]) / .10) ** 2)), g.flat[i][1]) for i in pins], depth=.04, stiff=.12, wave=.010)
    g.info = dict(neckF=nF, neckB=nB, sh=[(.080, -.128)], co=[(.080, -.128)], ci=[pit], pit=[pit], hem=[(.182, -.475)], kind="top", hood=False, sleeves=False)
    for bk, n_, a_ in ((False, nF, aF), (True, nB, aB)):
        half = np.vstack([resample(n_, .01), resample(a_, .01)[1:]])
        g.patch("neckrib", band(half, .008), .0022, back=bk, step=.007)
    strapped(g, ((.080, -.130), (.080, -.174)))
    g.build(low_tris=520)


def maxiskirt():
    w = .172
    half = [("waist", [(0, 0), (w, 0)]), ("seam", curve((w, 0), (.212, -.14), (.262, -.48), (.318, -.95))), ("hem", curve((.318, -.95), (.17, -.968), (0, -.972)))]
    g = Garment("maxiskirt", half, half, seed=54, step=.019)
    pins = g.sel(lambda p, l, s: l == "waist" or (s == 0 and p[1] > -.001))

    g.simulate(pins, [(g.flat[i][0] * .97, g.side[i] * .02, g.flat[i][1]) for i in pins], depth=.055, hold=.05, wave=.004, stiff=.3)
    # flutes that open out towards the hem; the back is half a fold out of step
    k = np.clip(-(g.flat[:, 1] + .05) / .80, 0, 1) ** .8
    u = g.flat[:, 0] / (.172 + .16 * k)
    f = np.where(g.side < 0, np.cos(u * 21), np.cos(u * 21 + math.pi)) * np.where(g.side == 0, .15, 1)
    g.x = g.x + g.n * (.019 * k * f)[:, None]
    g.n = normals(g.x, g.F)
    g.info = dict(kind="skirt", w=[(w, 0)], hem=[(.318, -.95)])
    waistband(g, w, .036, loops=False, fly=False)
    g.build(low_tris=1000)


# ---------- bottoms ----------
def flares():
    g = pants("flares", w=.195, hip=(.240, -.20), knee=(.222, -.60), ho=(.312, -1.06), hi=(.012, -1.07), iknee=(.066, -.62), crotch=-.30, seed=55, stiff=.5, depth=.045)
    waistband(g, .195)
    backpockets(g, y=-.150, w=.128, h=.145)
    g.build(low_tris=620)


def jorts():
    g = pants("jorts", w=.215, hip=(.292, -.24), ho=(.335, -.69), hi=(.032, -.70), crotch=-.37, seed=56, stiff=.5, depth=.06)
    waistband(g, .215)
    backpockets(g, y=-.172, w=.155, h=.175)
    for s in (-1, 1):
        for q in ((.06, -.045), (.212, -.115)):
            g.button((s * q[0], q[1]), .0038, off=.003)
    g.build(low_tris=560)


def overalls():
    top_, pit, hip, ho, hi, cr = -.185, (.222, -.430), (.268, -.60), (.272, -1.225), (.050, -1.235), (0, -.72)
    a, b = .066, .106  # strap edges at the shoulder
    legs = [("seam", curve(pit, hip, ((hip[0] + ho[0]) / 2 + .004, -.90), ho)), ("cuff", [ho, hi]), ("seam", curve(hi, (.022, -.98), cr))]
    nF = [(0, top_), (.072, top_), (a, 0)]
    nB = curve((0, -.215), (.030, -.170), (.056, -.070), (a, 0))
    side = lambda x: curve((b, 0), (.112, -.10), (x, -.20), (x + .022, -.31), pit)
    F_ = [("neck", nF), ("shoulder", [(a, 0), (b, 0)]), ("cuff", side(.122))] + legs
    B_ = [("neck", nB), ("shoulder", [(a, 0), (b, 0)]), ("cuff", side(.118))] + legs
    g = Garment("overalls", F_, B_, seed=57)
    pins = g.sel(lambda p, l, s: l == "shoulder" or (s == 0 and p[1] > -.001))
    bib = g.sel(lambda p, l, s: l == "neck" and s == -1 and abs(p[1] - top_) < 1e-6)
    tg = [(g.flat[i][0] * .97, 0, g.flat[i][1]) for i in pins] + [(g.flat[i][0] * .97, -.034 - .006 * (1 - (g.flat[i][0] / .075) ** 2), g.flat[i][1]) for i in bib]
    g.simulate(pins + bib, tg, depth=.055, stiff=.6, wave=.004)
    g.info = dict(neckF=nF, neckB=nB, sh=[(b, 0)], co=[(b, 0)], ci=[pit], pit=[pit], hem=[(ho[0], ho[1])], kind="top", hood=False, sleeves=False, crotch=[cr], ho=[ho], hi=[hi], hip=[hip])
    g.patch("hemband", [(-.112, top_ - .002), (.112, top_ - .002), (.116, top_ - .030), (-.116, top_ - .030)], .003)
    g.patch("chest", rect(0, -.300, .150, .130, .012), .005)
    for bk in (False, True):
        g.patch("waistband", [(-.224, -.432), (.224, -.432), (.234, -.470), (-.234, -.470)], .005, back=bk)
    line(g, "front", (.004, -.474), (.004, -.60))
    for s in (-1, 1):
        g.patch("belt", sided(s, [(a + .001, -.004), (b - .001, -.004), (.111, -.198), (.071, -.198)]), .006)
        g.patch("belt", sided(s, [(a + .001, -.004), (b - .001, -.004), (.108, -.10), (.100, -.165), (.040, -.165), (.058, -.07)]), .004, back=True)
        # buckle: a wire loop over a button
        x, y = s * .090, -.196
        wire(g, (x, y), [(-.021, .016), (.021, .016), (.021, -.002), (.009, -.024), (-.009, -.024), (-.021, -.002)], .0024, .013)
        g.button((x, y - .012), .0085, off=.012)
        g.button((s * .222, -.452), .0070, off=.010)
        g.button((s * .236, -.500), .0070, off=.006)
        g.patch("pocket", sided(s, [(.120, -.474), (.232, -.474), (.262, -.600), (.262, -.650), (.120, -.650)]), .006)
        g.patch("backpocket", [(s * .115 - .068, -.535), (s * .115 + .068, -.535), (s * .115 + .063, -.670), (s * .115, -.695), (s * .115 - .063, -.670)], .005, back=True)
    g.build(low_tris=950)


ALL = [ma1, balmacaan, vest, moto, blazer, parka, trackjacket, cardigan, turtleneck, quarterzip, sweatervest, jersey, hoops, cami, maxiskirt, flares, jorts, overalls]

if __name__ == "__main__":
    cli(ALL, __file__)
