# pantalonii adevarati pentru un corp Quaternius (ca build.py pentru hainele de sus): fiecare crac e un tub facut din
# inele, de la talie pana la tiv. Inelul urmareste corpul (putin umflat) acolo unde pantalonii stau pe el (talie, sold,
# la cei mulati tot piciorul) si o forma proprie croielii mai jos: coloana dreapta (pantalonii largi, cargo), butoi
# (blugii largi de femeie), drept (blugii barbatului), larg pana deasupra genunchiului (pantalonii scurti ai barbatului).
# Deasupra crotch-ului cele doua jumatati se intalnesc pe mijloc (cusatura din fata si din spate); greutatile pe oase
# sunt luate din picior. Rulare (Blender 4+/5), din folderul proiectului:
#   blender -b --python scripts/garments/pants.py -- public/characters/body_female.glb public/characters/bottom_wide_female.glb wide
# (kind: wide | cargo | shorts | jeans (femeie, butoi) | straight (barbat); body: female | male)
import bpy, bmesh, sys, math, os
from mathutils import Vector
from mathutils.kdtree import KDTree
from mathutils.bvhtree import BVHTree

argv = sys.argv[sys.argv.index("--") + 1:]
SRC, OUT, KIND = argv[0], argv[1], argv[2]
FEMALE = "female" in os.path.basename(SRC).lower()

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
arm = bpy.data.objects["Armature"]
body = [o for o in bpy.data.objects if o.type == "MESH" and "superhero" in o.name.lower()][0]
for o in list(bpy.data.objects):
    if o not in (arm, body):
        bpy.data.objects.remove(o, do_unlink=True)
bones = arm.data.bones
verts = body.data.vertices


def P(n): return bones[n].head_local.copy()


# inaltimile ca in joc: b = metri ai unui om de 1,80 (vezi bodyPos in garments.ts)
zs = [v.co.z for v in verts]
SOLE = min(zs)
U = (max(zs) - SOLE) / 1.8
def bz(b): return SOLE + b * U
def m(x): return x * U
HIP, KNEE, ANK = P("thigh_l"), P("calf_l"), P("foot_l")


def ramp(x, a, b):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def body_bvh(inflate, smooth=2):
    bm = bmesh.new()
    bm.from_mesh(body.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
    for _ in range(smooth):
        bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.normal_update()
    for v in bm.verts:
        v.co += v.normal * inflate
    t = BVHTree.FromBMesh(bm)
    bm.free()
    return t


raw = body_bvh(0.0, 0)
# crotch-ul corpului: de jos in sus, pe mijloc
_h = raw.ray_cast(Vector((0, HIP.y, SOLE + 0.01)), Vector((0, 0, 1)), 3.0)[0]
CROTCH = _h.z if _h else bz(0.9)

# --- croiala fiecarui fel de pantaloni
# waist / hem: unde incep si unde se termina (b); instep: pana unde urca tivul in fata (b), peste pantof; fit: cat de departe de corp stau unde sunt pe el;
# shape: column | barrel | leg | None (mulati); pockets: buzunarele cargo; folds: cat de adanci sunt faldurile jos;
# ease: aer in plus pe coapsa (butoi, jean); knee / hemr: raza cracului la genunchi / la tiv (jean); stack: faldurile
# orizontale de deasupra pantofului, unde se aduna blugii; hull: materialul gros (denim) trece drept peste adancituri (vezi mai jos)
STYLES = {
    "wide": dict(waist=1.09, hem=0.004, instep=0.12, fit=0.006, shape="column", out=0.022, inner=0.014, depth=0.022, sq=2.6, folds=0.004),
    "cargo": dict(waist=1.065, hem=0.012, instep=0.12, fit=0.007, shape="column", out=0.012, inner=0.022, depth=0.012, sq=2.3, folds=0.004, pockets=True),
    # blugii largi (wide leg): talie inalta, largi de pe coapsa, cad drept (putin mai largi jos) pana pe pantof, unde se aduna
    "jeans": dict(waist=1.07, hem=0.006, instep=0.13, fit=0.012, shape="jean", ease=0.026, knee=0.098, hemr=0.104, hull=True, folds=0.003, stack=0.008),
    "straight": dict(waist=1.065, hem=0.006, instep=0.13, fit=0.012, shape="jean", ease=0.026, knee=0.102, hemr=0.108, hull=True, folds=0.003, stack=0.008),
    "shorts_female": dict(waist=1.08, hem=0.74, fit=0.003, shape=None, folds=0.0),
    "shorts_male": dict(waist=1.08, hem=0.64, fit=0.008, shape="leg", ax=0.02, ay=0.018, flare=0.008, folds=0.002),
}
S = STYLES[f"shorts_{'female' if FEMALE else 'male'}" if KIND == "shorts" else KIND]
TOP, BOT = bz(S["waist"]), bz(S["hem"])
fit = body_bvh(m(S["fit"]), 0)
N = 64
STEP = m(0.008)
GAP = m(0.004)
# pantalonii se unesc pe mijloc putin sub crotch-ul corpului (stau peste el, nu in el)
JOIN = CROTCH - m(0.012)


def leg_center(z):
    # pe linia piciorului (osul coapsei, apoi al gambei); deasupra soldului, drept in sus
    if z >= HIP.z:
        return Vector((HIP.x, HIP.y, z))
    a, b = (HIP, KNEE) if z >= KNEE.z else (KNEE, ANK)
    t = (a.z - z) / (a.z - b.z)
    p = a.lerp(b, min(1.0, t))
    return Vector((p.x, p.y, z))


def dirs():
    return [Vector((math.cos(2 * math.pi * k / N), math.sin(2 * math.pi * k / N), 0)) for k in range(N)]


D = dirs()
# ringurile, de sus in jos
ZS = []
z = TOP
while z > BOT:
    ZS.append(z)
    z -= STEP
ZS.append(BOT)

# 1) unde e corpul (umflat cat sta haina pe el) pe fiecare directie, la fiecare inaltime
base = []
for z in ZS:
    c = leg_center(z)
    row = []
    for d in D:
        hit = fit.ray_cast(c, d, m(0.6))[0]
        row.append((hit - c).length if hit else 0.0)
    base.append(row)


# masurile piciorului la fiecare inaltime (din punctele de pe corp, doar ce e pe partea lui), netezite pe inaltime
def dims(i):
    c = leg_center(ZS[i])
    pts = [c + D[k] * base[i][k] for k in range(N) if base[i][k] > 0]
    pts = [p for p in pts if p.x > 0] or [c]
    return (min(p.x for p in pts), max(p.x for p in pts), min(p.y for p in pts), max(p.y for p in pts))


DIM = [dims(i) for i in range(len(ZS))]
def smooth_dims(w):
    out = []
    for i in range(len(ZS)):
        lo, hi = max(0, i - w), min(len(ZS), i + w + 1)
        out.append(tuple(sum(DIM[j][q] for j in range(lo, hi)) / (hi - lo) for q in range(4)))
    return out
SDIM = smooth_dims(8)

# soldul: cel mai lat loc dintre crotch si talie (de acolo cad drept pantalonii largi)
hip_rows = [i for i, z in enumerate(ZS) if CROTCH - m(0.02) < z < bz(1.02)]
HI = max(hip_rows, key=lambda i: DIM[i][1]) if hip_rows else 0
ZH = ZS[HI]


def superellipse_t(c, d, E, a, b, n):
    # cat de departe de c, pe directia d, iese din superelipsa (centru E, semiaxe a, b)
    def f(t):
        p = c + d * t
        return (abs(p.x - E.x) / a) ** n + (abs(p.y - E.y) / b) ** n - 1
    lo, hi = 0.0, m(0.8)
    if f(lo) > 0:
        return 0.0
    for _ in range(30):
        mid = (lo + hi) / 2
        if f(mid) > 0:
            hi = mid
        else:
            lo = mid
    return lo


# 2) forma croielii
fall = {"front": None, "back": None, "out": None}
design = []
for i, z in enumerate(ZS):
    c = leg_center(z)
    row = [0.0] * N
    shape = S["shape"]
    if shape:
        ix, ox, fy, by = SDIM[i]
        below = z < CROTCH
        if shape == "column":
            # cade drept de sub betelie: fiecare inel e macar cat cele de deasupra lui (in afara, in fata, in spate),
            # deci peste sold si fese pantalonii nu se mai strang spre glezna; mai larg cu cat coboara
            if fall["out"] is None:
                fall["out"], fall["front"], fall["back"] = ox, fy, by
            fall["out"], fall["front"], fall["back"] = max(fall["out"], ox), min(fall["front"], fy), max(fall["back"], by)
            loose = ramp(TOP - z, m(0.03), m(0.22))
            w = ramp(TOP - z, m(0.025), m(0.07))
            o = fall["out"] + m(S["out"]) * loose
            fr = fall["front"] - m(S["depth"]) * loose
            bk = fall["back"] + m(S["depth"]) * loose
            inner = max(GAP, ix - m(S["inner"])) if below else 0.0
            E = Vector(((o + inner) / 2, (fr + bk) / 2, z))
            a, b = max(m(0.02), (o - inner) / 2), max(m(0.02), (bk - fr) / 2)
            n = S["sq"]
        elif shape == "barrel":
            # largi de la coapsa, cel mai largi la genunchi, si putin stransi la glezna (curba spre exterior)
            t = max(0.0, min(1.0, (CROTCH - z) / (CROTCH - BOT)))
            # (sus, la coapsa, aproape drepti; cel mai largi la genunchi; spre glezna se strang la loc)
            bulge = math.sin(math.pi * min(1.0, t / 0.95)) ** 1.6 if t > 0 else 0.0
            w = ramp(CROTCH + m(0.06) - z, 0, m(0.12))
            hw, hd = (ox - ix) / 2, (by - fy) / 2
            E = Vector(((ix + ox) / 2 + m(0.016) * bulge, (fy + by) / 2, z))
            a = hw + m(0.014 + S.get("ease", 0.0)) + m(0.034) * bulge
            b = hd + m(0.012 + S.get("ease", 0.0)) + m(0.024) * bulge
            if t > 0.8:
                a, b = max(a, hw + m(0.026)), max(b, hd + m(0.024))
            n = 2.2
        elif shape == "jean":
            # blugi drepti: largi pe coapsa (cat ea, plus aer), se strang drept pana la genunchi si de acolo cad drept
            # pana pe pantof. Masurile nu urmaresc piciorul de la o inaltime la alta (genunchiul, gamba): asta ii facea
            # sa arate a colanti
            if fall["out"] is None:
                i0 = min(range(len(ZS)), key=lambda q: abs(ZS[q] - (CROTCH - m(0.03))))
                tx, tox, tfy, tby = SDIM[i0]
                fall["out"] = ((tox - tx) / 2, (tby - tfy) / 2, Vector(((tx + tox) / 2, (tfy + tby) / 2, 0)))
            hw0, hd0, C0 = fall["out"]
            # (incepe de mai sus, de pe sold: trecerea de la sold la crac e lina, fara treapta)
            w = ramp(CROTCH + m(0.12) - z, 0, m(0.16))
            tk = ramp(CROTCH - z, 0, CROTCH - KNEE.z)
            tl = max(0.0, min(1.0, (KNEE.z - z) / max(m(0.05), KNEE.z - BOT)))
            ka, kb = m(S["knee"]), m(S["knee"]) * 0.97
            ha, hb = m(S["hemr"]), m(S["hemr"]) * 0.97
            if z >= KNEE.z:
                a = hw0 + m(S["ease"]) + (ka - hw0 - m(S["ease"])) * tk
                b = hd0 + m(S["ease"]) + (kb - hd0 - m(S["ease"])) * tk
            else:
                a, b = ka + (ha - ka) * tl, kb + (hb - kb) * tl
            hw, hd = (ox - ix) / 2, (by - fy) / 2
            a, b = max(a, hw + m(0.014)), max(b, hd + m(0.02))
            # centrul: sus al coapsei, jos pe linia piciorului (gamba nu impinge cracul inapoi)
            E = Vector((C0.x + (c.x - C0.x) * tk, C0.y + (c.y - C0.y) * tk, z))
            n = 2.2
        else:  # leg
            t = max(0.0, min(1.0, (CROTCH - z) / max(m(0.05), CROTCH - BOT)))
            w = ramp(CROTCH + m(0.04) - z, 0, m(0.08))
            hw, hd = (ox - ix) / 2, (by - fy) / 2
            fl = m(S.get("flare", 0.0)) * t
            E = Vector(((ix + ox) / 2, (fy + by) / 2, z))
            a = max(hw + m(S["ax"]) + fl, m(S.get("minr", 0.0)))
            b = max(hd + m(S["ay"]) + fl, m(S.get("minr", 0.0)))
            n = 2.0
        if w > 0:
            for k in range(N):
                row[k] = superellipse_t(c, D[k], E, a, b, n) * w
    design.append(row)

# pantalonii lungi cad peste pantof (nu intra in el): jos, cracul e macar cat pantoful (cel mai inalt, bocancul) plus
# putin aer. Pantoful, ca in shoes.ts: laba masurata pe corp, cu peretele, gulerul si talpa lui; in spate, de la
# calcai pana la gatul pantofului, urca pana la gura bocancului. Mai sus, cracul se strange lin
if S.get("instep"):
    fwd = (P("ball_l") - ANK) if "ball_l" in bones else Vector((0, -1, 0))
    fwd.z = 0
    fwd.normalize()
    side_v = Vector((-fwd.y, fwd.x, 0))
    foot = []
    for v in verts:
        dlt = v.co - ANK
        along, across = dlt.dot(fwd), dlt.dot(side_v)
        if abs(across) < m(0.08) and -m(0.12) < along < m(0.3) and v.co.z < ANK.z + m(0.015):
            foot.append((v.co.x, v.co.y, along, v.co.z))
    FRONT = max(p[2] for p in foot)
    THROAT = FRONT * 0.14
    FOOT_TOP = max(p[3] for p in foot) - SOLE
    # gura bocancului: talpa 0,026 + 1,9 x inaltimea gleznei + gulerul captusit
    SHOE_TOP = SOLE + m(0.026) + (ANK.z - SOLE) * 1.9 + m(0.008)
    CLEAR = m(0.006 + 0.008 + 0.008)

    def hull(pts):
        pts = sorted(set(pts))
        if len(pts) < 3:
            return pts
        def cr(o, a, b): return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
        lo, up = [], []
        for p in pts:
            while len(lo) >= 2 and cr(lo[-2], lo[-1], p) <= 0:
                lo.pop()
            lo.append(p)
        for p in reversed(pts):
            while len(up) >= 2 and cr(up[-2], up[-1], p) <= 0:
                up.pop()
            up.append(p)
        return lo[:-1] + up[:-1]

    # (doar de la calcai pana putin dupa gatul pantofului: in fata tivul e ridicat, iar mai in fata cracul ar iesi ca
    # o streasina peste varf)
    H_BACK = hull([(round(p[0], 5), round(p[1], 5)) for p in foot if p[2] <= THROAT + m(0.03)])

    def exit_dist(poly, c, d):
        # cat merge raza din c pe directia d pana iese din poligonul convex (0 daca c e in afara lui)
        best = None
        for a, b in zip(poly, poly[1:] + poly[:1]):
            ex, ey = b[0] - a[0], b[1] - a[1]
            den = d.x * ey - d.y * ex
            if abs(den) < 1e-12:
                continue
            t = ((a[0] - c.x) * ey - (a[1] - c.y) * ex) / den
            s = ((a[0] - c.x) * d.y - (a[1] - c.y) * d.x) / den
            if t > 0 and -1e-9 <= s <= 1 + 1e-9:
                best = t if best is None else max(best, t)
        return best or 0.0

    for i, z in enumerate(ZS):
        if z > SHOE_TOP + m(0.08):
            continue
        c = leg_center(z)
        poly = H_BACK
        fade = 1 - ramp(z, SHOE_TOP, SHOE_TOP + m(0.08))
        for k in range(N):
            need = exit_dist(poly, c, D[k])
            if need > 0:
                need += CLEAR
                base[i][k] = max(base[i][k], base[i][k] + (need - base[i][k]) * fade)

# 3) inelele: cel mai departe dintre corp si croiala (distanta de la linia piciorului, pe fiecare directie),
# netezita pe verticala (fara trepte intre inele) dar niciodata sub corp; falduri jos; pe mijloc se opresc in x = 0
RR = [[max(base[i][k], design[i][k]) for k in range(N)] for i in range(len(ZS))]
for _ in range(4):
    nxt = [r[:] for r in RR]
    for i in range(1, len(ZS) - 1):
        for k in range(N):
            nxt[i][k] = max(base[i][k], (RR[i - 1][k] + RR[i][k] * 2 + RR[i + 1][k]) / 4)
    RR = nxt
seam = set()
grid = []
for i, z in enumerate(ZS):
    c = leg_center(z)
    ring = []
    t = max(0.0, min(1.0, (CROTCH - z) / max(m(0.05), CROTCH - BOT)))
    amp = m(S["folds"]) * t ** 1.5
    for k in range(N):
        r = RR[i][k]
        th = 2 * math.pi * k / N
        if amp > 0 and design[i][k] >= base[i][k]:
            r += amp * (0.5 + 0.5 * math.sin(th * 5 + z / U * 9.0) * math.sin(th * 3 - z / U * 5.0))
        if S.get("stack"):
            # unde se aduna blugii pe pantof: cute orizontale, cate una la cativa centimetri, putin strambe
            hz = (z - SOLE) / U
            st = 1 - ramp(hz, 0.1, 0.24)
            r += m(S["stack"]) * st * (0.5 + 0.5 * math.sin(hz / 0.032 * 2 * math.pi + math.sin(th * 2) * 1.2))
        p = c + D[k] * r
        if p.x < 0 or (z < JOIN and p.x < GAP):
            dx = D[k].x
            if z >= JOIN:
                p = c + D[k] * ((0 - c.x) / dx) if dx < -1e-6 else Vector((0, p.y, z))
                p.x = 0.0
                seam.add((i, k))
            else:
                p = c + D[k] * ((GAP - c.x) / dx) if dx < -1e-6 else Vector((GAP, p.y, z))
        ring.append(p)
    grid.append(ring)

# denimul e gros si tare: nu intra intre fese si nici intre picioare, sub burta; trece drept de pe o rotunjime pe alta.
# Deasupra crotch-ului, sectiunea intreaga (ambele jumatati) devine convexa: fiecare punct iese pana la infasuratoarea
# convexa a sectiunii; cele de pe mijloc (x = 0) se duc in fata / in spate cat ea
def hull2d(pts):
    pts = sorted(set(pts))
    if len(pts) < 3:
        return pts
    def cr(o, a, b): return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lo, up = [], []
    for q in pts:
        while len(lo) >= 2 and cr(lo[-2], lo[-1], q) <= 0:
            lo.pop()
        lo.append(q)
    for q in reversed(pts):
        while len(up) >= 2 and cr(up[-2], up[-1], q) <= 0:
            up.pop()
        up.append(q)
    return lo[:-1] + up[:-1]


def ray_exit(poly, c, d):
    best = None
    for a, b in zip(poly, poly[1:] + poly[:1]):
        ex, ey = b[0] - a[0], b[1] - a[1]
        den = d.x * ey - d.y * ex
        if abs(den) < 1e-12:
            continue
        t = ((a[0] - c.x) * ey - (a[1] - c.y) * ex) / den
        s_ = ((a[0] - c.x) * d.y - (a[1] - c.y) * d.x) / den
        if t > 0 and -1e-9 <= s_ <= 1 + 1e-9:
            best = t if best is None else max(best, t)
    return best


def y_at_center(poly, front):
    # unde taie infasuratoarea planul x = 0: cel mai in fata (front) / cel mai in spate punct
    ys = []
    for a, b in zip(poly, poly[1:] + poly[:1]):
        if (a[0] <= 0 <= b[0]) or (b[0] <= 0 <= a[0]):
            if abs(b[0] - a[0]) < 1e-12:
                ys += [a[1], b[1]]
            else:
                t = (0 - a[0]) / (b[0] - a[0])
                ys.append(a[1] + (b[1] - a[1]) * t)
    if not ys:
        return None
    return min(ys) if front else max(ys)


if S.get("hull"):
    for i, z in enumerate(ZS):
        # (si putin sub crotch, trecand treptat: picioarele raman separate, dar fara scobitura de la intalnire)
        if z < JOIN:
            continue
        c = leg_center(z)
        ring = grid[i]
        pts = [(round(p.x, 6), round(p.y, 6)) for p in ring] + [(round(-p.x, 6), round(p.y, 6)) for p in ring]
        poly = hull2d(pts)
        if len(poly) < 3:
            continue
        yf, yb = y_at_center(poly, True), y_at_center(poly, False)
        for k in range(N):
            p = ring[k]
            if (i, k) in seam or p.x < m(0.0005):
                if yf is not None and yb is not None:
                    # pe mijloc: in fata (y < centrul) pana la infasuratoare in fata, in spate la fel
                    ring[k] = Vector((0.0, yf if p.y < c.y else yb, z))
                continue
            t = ray_exit(poly, c, D[k])
            if t is None:
                continue
            q = c + D[k] * t
            if q.x < 0:
                # raza trece de mijloc inainte sa iasa: punctul ajunge pe cusatura din mijloc (altfel ar ramane o
                # treapta langa ea)
                if yf is not None and yb is not None:
                    ring[k] = Vector((0.0, yf if D[k].y < 0 else yb, z))
                continue
            if (q - c).length > (p - c).length:
                ring[k] = Vector((q.x, q.y, z))

# tivul pantalonilor lungi sta pe pantof: in fata urca peste gatul lui (altfel pantoful ar ramane in crac si i-ar
# iesi doar sireturile prin material), in spate ramane jos, pe calcai. Pe fiecare coloana, punctele de sub tiv se
# strang in punctul tivului (se unesc apoi)
if S.get("instep"):
    for k in range(N):
        front = max(0.0, -D[k].y)
        hz = BOT + (bz(S["instep"]) - BOT) * front ** 2
        if hz <= BOT + 1e-6:
            continue
        j = max(i for i in range(len(ZS)) if ZS[i] >= hz)
        if j + 1 < len(ZS):
            a, b = grid[j][k], grid[j + 1][k]
            t = (a.z - hz) / max(1e-9, a.z - b.z)
            p = a.lerp(b, t)
            for i in range(j + 1, len(ZS)):
                grid[i][k] = p.copy()

# 4) plasa: craca stanga, oglindita in dreapta, unite pe mijloc
bm = bmesh.new()
L = [[bm.verts.new(p) for p in ring] for ring in grid]
R = [[bm.verts.new(Vector((-p.x, p.y, p.z))) for p in ring] for ring in grid]
for side in (L, R):
    for i in range(len(side) - 1):
        for k in range(N):
            q = (side[i][k], side[i][(k + 1) % N], side[i + 1][(k + 1) % N], side[i + 1][k])
            try:
                bm.faces.new(q if side is L else q[::-1])
            except ValueError:
                pass
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=m(0.0005))
# fetele ramase intregi in planul de pe mijloc sunt inauntru (intre cele doua jumatati)
inside = [f for f in bm.faces if all(abs(v.co.x) < m(0.0002) for v in f.verts)]
bmesh.ops.delete(bm, geom=inside, context="FACES")
bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=m(0.0003))
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)


# 5) buzunarele cargo: pe lateralul coapsei, putin spre fata, cu clapa deasupra
def pocket(side, z0, z1, k0, k1, depth, name):
    # un petic pe suprafata cracului (dupa inele), umflat in afara, cu pereti pana la suprafata
    i0 = min(range(len(ZS)), key=lambda i: abs(ZS[i] - z1))
    i1 = min(range(len(ZS)), key=lambda i: abs(ZS[i] - z0))
    ks = list(range(k0, k1 + 1))
    top, wall = [], []
    for i in range(i0, i1 + 1):
        rt, rw = [], []
        for k in ks:
            p = grid[i][k % N].copy()
            c = leg_center(ZS[i])
            out = (p - c)
            out.z = 0
            out.normalize()
            u = (i - i0) / max(1, i1 - i0)
            s = (k - k0) / max(1, k1 - k0)
            edge = min(u, 1 - u, s, 1 - s)
            bulge = depth * (0.55 + 0.45 * min(1.0, edge * 5))
            q = p + out * bulge
            base_p = p + out * m(0.001)
            if side < 0:
                q.x, base_p.x = -q.x, -base_p.x
            rt.append(bm.verts.new(q))
            rw.append(bm.verts.new(base_p))
        top.append(rt)
        wall.append(rw)
    nI, nK = len(top), len(ks)
    for i in range(nI - 1):
        for j in range(nK - 1):
            q = (top[i][j], top[i][j + 1], top[i + 1][j + 1], top[i + 1][j])
            bm.faces.new(q if side > 0 else q[::-1])
    # peretii pe margine
    rim = [(0, j) for j in range(nK)] + [(i, nK - 1) for i in range(1, nI)] + [(nI - 1, j) for j in range(nK - 2, -1, -1)] + [(i, 0) for i in range(nI - 2, 0, -1)]
    for a in range(len(rim)):
        (i, j), (i2, j2) = rim[a], rim[(a + 1) % len(rim)]
        q = (top[i][j], top[i2][j2], wall[i2][j2], wall[i][j])
        try:
            bm.faces.new(q if side > 0 else q[::-1])
        except ValueError:
            pass


if S.get("pockets"):
    # unghiurile: 0 = in afara (x), negativ = spre fata (-y)
    def kk(deg): return int(round(deg / 360 * N))
    for side in (1, -1):
        pocket(side, bz(0.55), bz(0.79), kk(-62), kk(22), m(0.014), "pocket")
        pocket(side, bz(0.75), bz(0.81), kk(-66), kk(26), m(0.02), "flap")

# (si buzunarele cu fata in afara)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

# coordonatele de pe material: UVMap = (cat ai merge in jurul piciorului de la cusatura laterala, inaltimea), in metri
# de om de 1,80, deci tesatura are aceeasi marime peste tot; Seams = (unghiul in jurul piciorului / pi, 0): 0 pe
# cusatura laterala (in afara), +-1 pe cea dinauntru, negativ in fata. Din el se deseneaza cusaturile (garments.ts)
RMEAN = [sum(r) / len(r) for r in RR]


def theta_of(co):
    c = leg_center(co.z)
    return math.atan2(co.y - c.y, abs(co.x) - c.x), c


uv_main = bm.loops.layers.uv.new("UVMap")
uv_seam = bm.loops.layers.uv.new("Seams")
for f in bm.faces:
    ths = [theta_of(l.vert.co)[0] for l in f.loops]
    # fata care trece peste cusatura dinauntru (unghiul sare de la +pi la -pi): toate de aceeasi parte
    if max(ths) - min(ths) > math.pi:
        ths = [t + 2 * math.pi if t < 0 else t for t in ths]
    for l, th in zip(f.loops, ths):
        co = l.vert.co
        i = max(0, min(len(ZS) - 1, int(round((TOP - co.z) / STEP))))
        l[uv_main].uv = (th * RMEAN[i] / U, (co.z - SOLE) / U)
        # (fara sa-l aducem inapoi intre -1 si 1: pe o fata, valorile trebuie sa mearga continuu; shaderul il aduce)
        l[uv_seam].uv = (th / math.pi, 0.0)
bm.normal_update()
mesh = bpy.data.meshes.new("Pants")
bm.to_mesh(mesh)
bm.free()
g = bpy.data.objects.new("Pants", mesh)
bpy.context.scene.collection.objects.link(g)

# 6) greutatile: din picioare (fiecare jumatate din piciorul ei), sus din bazin; fara laba piciorului
W = []
names = {gr.index: gr.name for gr in body.vertex_groups}
for v in verts:
    W.append({names[x.group]: x.weight for x in v.groups if x.weight > 0.001})
OK = {"pelvis", "spine_01", "spine_02", "thigh_l", "thigh_r", "calf_l", "calf_r"}


def kd_of(cond):
    idx = [i for i, v in enumerate(verts) if cond(v.co)]
    kd = KDTree(len(idx))
    for i in idx:
        kd.insert(verts[i].co, i)
    kd.balance()
    return kd


kd_all = kd_of(lambda c: c.z > CROTCH - m(0.1) and abs(c.x) < m(0.3))
kd_l = kd_of(lambda c: c.x > m(0.02) and c.z < CROTCH + m(0.05) and c.z > SOLE + m(0.1))
kd_r = kd_of(lambda c: c.x < -m(0.02) and c.z < CROTCH + m(0.05) and c.z > SOLE + m(0.1))
groups = {}
for v in g.data.vertices:
    c = v.co
    kd = kd_all if c.z > CROTCH + m(0.02) else (kd_l if c.x > 0 else kd_r)
    q = Vector((c.x, c.y, max(c.z, SOLE + m(0.12))))
    acc = {}
    for co, i, d in kd.find_n(q, 8):
        w = 1.0 / (d + m(0.01)) ** 2
        for n, x in W[i].items():
            if n in OK:
                acc[n] = acc.get(n, 0.0) + x * w
    if not acc:
        acc = {("calf_l" if c.x > 0 else "calf_r"): 1.0}
    best = sorted(acc.items(), key=lambda kv: -kv[1])[:4]
    s = sum(x for _, x in best) or 1
    for n, x in best:
        if n not in groups:
            groups[n] = g.vertex_groups.new(name=n)
        groups[n].add([v.index], x / s, "REPLACE")

bpy.ops.object.select_all(action="DESELECT")
g.select_set(True)
bpy.context.view_layer.objects.active = g
bpy.ops.object.shade_smooth()
bpy.ops.object.mode_set(mode="WEIGHT_PAINT")
bpy.ops.object.vertex_group_smooth(group_select_mode="ALL", factor=0.5, repeat=10)
bpy.ops.object.vertex_group_limit_total(group_select_mode="ALL", limit=4)
bpy.ops.object.vertex_group_normalize_all(group_select_mode="ALL", lock_active=False)
bpy.ops.object.mode_set(mode="OBJECT")
g.parent = arm
am = g.modifiers.new("Armature", "ARMATURE")
am.object = arm
g.data.materials.append(bpy.data.materials.new("Garment"))
print("PANTS", KIND, "verts", len(g.data.vertices), "faces", len(g.data.polygons), "crotch_b", round((CROTCH - SOLE) / U, 3), "hip_b", round((ZH - SOLE) / U, 3))

bpy.data.objects.remove(body, do_unlink=True)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", use_selection=True, export_skins=True,
                          export_animations=False, export_morph=False, export_materials="PLACEHOLDER")
print("WROTE", OUT)
