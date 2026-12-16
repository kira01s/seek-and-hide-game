# construieste hainele de sus adevarate pentru un corp Quaternius: volume netede in jurul trunchiului, umerilor si
# bratelor, unite (voxel remesh), cu falduri, gat, tiv si mansete taiate, detalii (guler, buzunare, fermoar, gluga),
# greutatile pe oase luate din corp. Rulare (Blender 4+/5), din folderul proiectului:
#   blender -b --python scripts/garments/build.py -- public/characters/body_female.glb public/characters/top_hoodie_female.glb hoodie
# (kind: hoodie | zipup | jacket | tshirt | longsleeve | tank; body: female | male)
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
def P(n): return bones[n].head_local.copy()
SH = P("upperarm_l"); EL = P("lowerarm_l"); WR = P("hand_l"); NECK = P("neck_01"); PELVIS = P("pelvis")
ARM_Y, ARM_Z = SH.y, SH.z
verts = body.data.vertices

# masurile corpului, ca in joc (b = pozitia in "metri" ai unui om de 1,80): buzunarele, benzile si cusaturile
# cad exact unde le umbreste si materialul (vezi COVER in garments.ts)
zs = [v.co.z for v in verts]
SOLE = min(zs)
U = (max(zs) - SOLE) / 1.8
def bz(y): return SOLE + y * U
# cat de gros e gatul si cat de lati umerii fata de corpul de femeie (dupa care s-au potrivit masurile de mai jos):
# barbatul are gatul ~25% mai gros si umerii mult mai lati, deci gatul si decolteul se scaleaza
_ring = [v.co for v in verts if abs(v.co.z - (NECK.z + 0.01)) < 0.008 and abs(v.co.x) < 0.1]
NECK_K = max(abs(c.x) for c in _ring) / 0.077
SHOULDER_K = (SH.x / U) / 0.154

# --- parametrii fiecarei haine
# torso/shoulder/upper/fore: cat de departe de corp sta haina (in metri); sleeves: long | short | None;
# gather / cuffGather: cat strange banda de jos si manseta; band: are banda tricotata jos; open: latimea deschiderii
# din fata; neck: elipsa gatului; collar: rib (guler tricotat) | jacket (guler intors) | None;
# fold: adancimea faldurilor; freq: cat de dese (geaca are falduri mai putine si mai mari); faces: cat de detaliata
CFG = {
    # hanoracul: larg, moale, cade drept de la piept; tiv si mansete tricotate care strang
    "hoodie": dict(hem=PELVIS.z + 0.035, torso=0.034, shoulder=0.032, upper=0.034, fore=0.03, sleeves="long",
                   cuff=WR.x - 0.03, gather=0.92, cuffGather=0.62, band=True, open=0, neck=(0.068, 0.068), tilt=6,
                   collar="rib", fold=0.006, freq=1.0, faces=9000),
    # hanoracul cu fermoar, deschis: la fel de larg, cu o fasie deschisa in fata si fermoarul pe margini
    "zipup": dict(hem=PELVIS.z + 0.03, torso=0.036, shoulder=0.032, upper=0.034, fore=0.03, sleeves="long",
                  cuff=WR.x - 0.03, gather=0.93, cuffGather=0.62, band=True, open=0.07, neck=(0.068, 0.068), tilt=6,
                  collar=None, fold=0.006, freq=1.0, faces=9000),
    # geaca: material mai tare, croiala dreapta, deschisa in fata; guler intors, fermoar, clapele buzunarelor
    "jacket": dict(hem=PELVIS.z + 0.045, torso=0.03, shoulder=0.03, upper=0.03, fore=0.028, sleeves="long",
                   cuff=WR.x - 0.035, gather=0.98, cuffGather=0.82, band=True, open=0.05, neck=(0.07, 0.07), tilt=8,
                   collar="jacket", fold=0.007, freq=0.65, faces=9000),
    # tricoul: croiala obisnuita (cade drept de la piept, nu pe corp), maneca scurta larga, guler rotund tricotat
    "tshirt": dict(hem=PELVIS.z + 0.005, torso=0.02, shoulder=0.02, upper=0.026, fore=0, sleeves="short",
                   cuff=EL.x - 0.12, gather=1.0, cuffGather=1.0, band=False, open=0, neck=(0.072, 0.07), tilt=12,
                   collar="rib", fold=0.0045, freq=1.0, faces=8000),
    # bluza cu maneca lunga: mai pe corp, manseta usor stransa
    "longsleeve": dict(hem=PELVIS.z + 0.005, torso=0.014, shoulder=0.014, upper=0.016, fore=0.014, sleeves="long",
                       cuff=WR.x - 0.035, gather=1.0, cuffGather=0.86, band=False, open=0, neck=(0.07, 0.068),
                       tilt=12, collar="rib", fold=0.0035, freq=1.2, faces=8000),
    # maioul: mulat pe corp (fit: cat din largimea invelisului ramane; doar intre sani materialul face punte), bretele
    # inguste pe mijlocul umarului, subrat adanc, decolteu rotund, margini tivite cu o banda tricotata
    "tank": dict(hem=PELVIS.z + 0.005, torso=0.012, shoulder=0.012, upper=0, fore=0, sleeves=None,
                 cuff=0, gather=1.0, cuffGather=1.0, band=False, open=0, neck=None, tilt=0,
                 collar=None, fold=0.002, freq=1.2, faces=7000, fit=0.2),
}[KIND]

# --- greutatile fiecarui varf al corpului, pe grupe
names = {g.index: g.name for g in body.vertex_groups}
TORSO = {"pelvis", "spine_01", "spine_02", "spine_03"}
def weights(v):
    return {names[g.group]: g.weight for g in v.groups if g.weight > 0.001}
W = [weights(v) for v in verts]
def part(i, group_set):
    return sum(w for n, w in W[i].items() if n in group_set)

def pts(cond):
    return [verts[i].co.copy() for i in range(len(verts)) if cond(i, verts[i].co)]

def ramp(x, a, b):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)

def hull_object(points, inflate, name):
    bm = bmesh.new()
    for p in points:
        bm.verts.new(p)
    bmesh.ops.convex_hull(bm, input=bm.verts)
    # varfurile din interior (nefolosite de invelis) se sterg
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bm.normal_update()
    # umflat: fiecare varf iese pe normala lui
    for v in bm.verts:
        v.co += v.normal * inflate
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob

def join(objs, active):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    active.select_set(True)
    bpy.context.view_layer.objects.active = active
    bpy.ops.object.join()
    return bpy.context.view_layer.objects.active

def mesh_object(bm, name):
    bm.normal_update()
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob

hem = CFG["hem"]
# maioul femeii e putin mai scurt: cat sa acopere burta (pana la betelia pantalonilor)
if KIND == "tank" and FEMALE:
    hem = PELVIS.z + float(os.environ.get("TANK_HEM", "0.04"))
sleeves = CFG["sleeves"]
neck_top = NECK.z + 0.005
parts = []
# trunchiul: varfurile corpului legate de coloana, intre tiv si baza gatului (fara brate si picioare)
# (plus soldul de sub tiv: altfel volumul s-ar rotunji chiar unde se taie tivul si marginea ar iesi zimtata)
parts.append(hull_object(pts(lambda i, c: hem - 0.05 < c.z < neck_top and abs(c.x) < SH.x + 0.01 and (part(i, TORSO | {"clavicle_l", "clavicle_r", "neck_01"}) > 0.6 or c.z < hem + 0.06)), CFG["torso"], "torso"))
for s in (1, -1):
    side = lambda c: c.x * s > 0
    clav = "clavicle_l" if s > 0 else "clavicle_r"
    up = "upperarm_l" if s > 0 else "upperarm_r"
    lo = "lowerarm_l" if s > 0 else "lowerarm_r"
    # umarul: de la clavicula pana pe la o treime din brat (la maiou doar pana la umar, unde trec bretelele)
    reach = 0.08 if sleeves else 0.0
    parts.append(hull_object(pts(lambda i, c: side(c) and part(i, {clav}) > 0.3 and SH.z - 0.12 < c.z < neck_top and abs(c.x) < SH.x + reach), CFG["shoulder"], "shoulder"))
    if not sleeves:
        continue
    upto = EL.x + 0.03 if sleeves == "long" else CFG["cuff"] + 0.03
    parts.append(hull_object(pts(lambda i, c: side(c) and part(i, {up}) > 0.4 and abs(c.x) < upto), CFG["upper"], "upper"))
    if sleeves == "long":
        parts.append(hull_object(pts(lambda i, c: side(c) and part(i, {lo}) > 0.4 and abs(c.x) < CFG["cuff"] + 0.02 and abs(c.x) > EL.x - 0.04), CFG["fore"], "fore"))
        # legatura cot: un invelis peste capetele bratului si antebratului
        parts.append(hull_object(pts(lambda i, c: side(c) and EL.x - 0.06 < abs(c.x) < EL.x + 0.06 and part(i, {up, lo}) > 0.5), CFG["fore"] + 0.002, "elbow"))

# unim totul intr-un singur volum (voxel remesh)
g = join(parts[1:], parts[0])
g.name = KIND
g.data.remesh_voxel_size = 0.006
g.data.use_remesh_fix_poles = True
bpy.ops.object.voxel_remesh()

# netezit: material moale, fara muchiile invelisurilor
bm = bmesh.new()
bm.from_mesh(g.data)
for _ in range(14):
    bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)

# benzile tricotate: tivul si mansetele sunt o banda separata, mai stransa decat haina (o treapta mica, ca la un hanorac real)
band_top = max(hem + 0.03, bz(1.045))
cuff_in = CFG["cuff"] - 0.045
cy = [v.co.y for v in bm.verts if abs(v.co.x) < SH.x and v.co.z < hem + 0.1]
cy = sum(cy) / max(1, len(cy))
for v in bm.verts:
    c = v.co
    if CFG["band"] and abs(c.x) < SH.x + 0.02:
        # deasupra benzii haina se umfla putin peste ea, apoi banda strange
        t = ramp(c.z, band_top + 0.012, band_top)
        k = 1 - (1 - CFG["gather"]) * t
        c.x *= k
        c.y = cy + (c.y - cy) * k
    if sleeves:
        t = ramp(abs(c.x), cuff_in - 0.015, cuff_in)
        if t > 0:
            k = 1 - (1 - CFG["cuffGather"]) * t
            c.y = ARM_Y + (c.y - ARM_Y) * k
            c.z = ARM_Z + (c.z - ARM_Z) * k

# haina nu intra in corp: pe mesh-ul dens (punctele vecine se misca la fel, deci suprafata ramane neteda),
# apoi o netezire si inca o verificare. Pe sold, haina trece si peste pantaloni (blugii, cargo stau la 2-4 cm de corp)
# haina nu intra in muschi: se masoara fata de o copie netezita a corpului (fara santurile dintre muschi, de ex.
# dintre trapezi, unde punctele impinse din doua parti s-ar incrucisa si haina s-ar sifona), umflata cat s-a strans
_sb = bmesh.new()
_sb.from_mesh(body.data)
bmesh.ops.remove_doubles(_sb, verts=_sb.verts, dist=0.0005)
# (maioul sta mulat: corpul netezit mai putin, altfel sanii / pieptul, care se turtesc la netezire, ar iesi prin el)
for _ in range(4 if KIND == "tank" else 12):
    bmesh.ops.smooth_vert(_sb, verts=_sb.verts, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
_sb.normal_update()
for v in _sb.verts:
    v.co += v.normal * (0.003 if KIND == "tank" else 0.004)
_sb.normal_update()
body_bvh = BVHTree.FromBMesh(_sb)
# corpul nenetezit: maioul, mulat, se verifica si fata de el (varfurile sanilor, pectoralii, soldurile)
_rb = bmesh.new()
_rb.from_mesh(body.data)
bmesh.ops.remove_doubles(_rb, verts=_rb.verts, dist=0.0005)
_rb.normal_update()
raw_bvh = BVHTree.FromBMesh(_rb)
# pe sold haina se masoara fata de un invelis convex al soldului (cum ar sta peste pantaloni), nu fata de corp:
# intre picioare corpul e scobit si haina ar fi impinsa in toate partile (o umflatura in fata)
hip_bm = bmesh.new()
for co in pts(lambda i, c: hem - 0.08 < c.z < band_top + 0.14 and abs(c.x) < SH.x and part(i, {"upperarm_l", "upperarm_r", "lowerarm_l", "lowerarm_r", "hand_l", "hand_r"}) < 0.2):
    hip_bm.verts.new(co)
bmesh.ops.convex_hull(hip_bm, input=hip_bm.verts)
bmesh.ops.delete(hip_bm, geom=[v for v in hip_bm.verts if not v.link_faces], context="VERTS")
# netezit (fetele plate ale invelisului s-ar vedea ca pete pe haina), apoi umflat la loc cat s-a strans
bmesh.ops.triangulate(hip_bm, faces=hip_bm.faces)
for _ in range(3):
    bmesh.ops.subdivide_edges(hip_bm, edges=[e for e in hip_bm.edges if e.calc_length() > 0.02], cuts=1, use_grid_fill=True)
    bmesh.ops.triangulate(hip_bm, faces=hip_bm.faces)
for _ in range(20):
    bmesh.ops.smooth_vert(hip_bm, verts=hip_bm.verts, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
hip_bm.normal_update()
for v in hip_bm.verts:
    v.co += v.normal * 0.004
hip_bm.normal_update()
hip_bvh = BVHTree.FromBMesh(hip_bm)
# (fara banda: mai putin, haina cade drept peste sold, dar tot peste betelia pantalonilor)
HIP = 0.03 if CFG["band"] or KIND == "tank" else 0.02  # (maioul: corpul de referinta e mai strans, deci mai mult)
def clearance(c):
    base = 0.005 if KIND == "tank" else 0.012
    # cu banda: clar sub ea; fara banda, haina cade lin de la talie peste sold (fara treapta)
    hi, lo = (band_top + 0.08, band_top + 0.01) if CFG["band"] else (band_top + 0.18, hem)
    return base + HIP * ramp(c.z, hi, lo) if abs(c.x) < SH.x or not sleeves else base
def nearest(tree_, co):
    if CFG["band"] and tree_ is body_bvh and abs(co.x) < SH.x and hem - 0.06 < co.z < band_top + 0.1:
        # la sold: doar invelisul neted (e oricum peste corp); amestecat cu corpul ar face pete
        b = hip_bvh.find_nearest(co)
        if b[0] is not None:
            return b
    return tree_.find_nearest(co)
def push_verts(vs, tree_, MIN):
    for v in vs:
        loc, nrm, idx, dist = nearest(tree_, v.co)
        if loc is None:
            continue
        m = MIN(v.co) if callable(MIN) else MIN
        d = (v.co - loc).dot(nrm)
        if d < m:
            v.co += nrm * (m - d)
# impingerea se intinde lin pe vecini (ca o umflatura moale), nu doar pe punctele care ating corpul: altfel haina
# s-ar turti exact unde atinge si s-ar vedea o treapta
def push_smooth(MIN, iters=12, tree_=None):
    req = {}
    for v in bm.verts:
        loc, nrm, _, _ = nearest(tree_ or body_bvh, v.co)
        if loc is None:
            continue
        d = (v.co - loc).dot(nrm)
        m = MIN(v.co)
        if d < m:
            req[v] = (nrm.normalized(), m - d)
    disp = {v: (req[v][0] * req[v][1] if v in req else Vector()) for v in bm.verts}
    nbs = {v: [e.other_vert(v) for e in v.link_edges] for v in bm.verts}
    for _ in range(iters):
        new = {}
        for v in bm.verts:
            nb = nbs[v]
            d = disp[v] * 0.5 + sum((disp[n] for n in nb), Vector()) * (0.5 / max(1, len(nb)))
            r = req.get(v)
            if r is not None:
                k = d.dot(r[0])
                if k < r[1]:
                    d = d + r[0] * (r[1] - k)
            new[v] = d
        disp = new
    for v in bm.verts:
        v.co += disp[v]
push_smooth(clearance, iters=45)
for _ in range(2):
    bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
push_smooth(clearance, iters=6)

# faldurile, ca la o haina adevarata: pe trunchi cad vertical de la piept in jos (mai adanci spre tiv), deasupra benzii
# materialul se aduna (falduri mici, dese), pe maneci se increteste spre manseta si in pliul cotului, iar sub umar
# materialul face cute oblice spre subrat
def folds():
    A = CFG["fold"]
    f = CFG["freq"]
    if not A:
        return
    bm.normal_update()
    chest = NECK.z - 0.13
    moves = []
    for v in bm.verts:
        c = v.co
        ax = abs(c.x)
        off = 0.0
        if ax < SH.x:
            th = math.atan2(c.x, -(c.y - cy))
            t = ramp(c.z, chest, chest - 0.2)
            in_band = CFG["band"] and c.z < band_top + 0.004
            if not in_band:
                # (multipli intregi ai unghiului: altfel pe mijlocul spatelui, unde unghiul sare de la 180 la -180, ar
                # aparea o cusatura falsa)
                off += A * t * math.sin(th * round(6 * f) + 1.7 * math.sin(th * 2 + 0.5))
                if CFG["band"]:
                    off += A * 0.7 * ramp(c.z, band_top + 0.06, band_top + 0.008) * math.sin(th * round(13 * f) + 2 * math.sin(th * 4))
        elif sleeves:
            ph = math.atan2(c.z - ARM_Z, c.y - ARM_Y)
            if sleeves == "long":
                t = ramp(ax, CFG["cuff"] - 0.22, CFG["cuff"] - 0.07) * (1 - ramp(ax, cuff_in + 0.005, cuff_in - 0.002))
                off += A * 1.1 * t * math.sin(ax * 95 * f + 1.5 * math.sin(ph * 2))
                e = max(0.0, 1 - abs(ax - EL.x) / 0.06) * (1.0 if c.y < ARM_Y else 0.35)
                off += A * 0.8 * e * math.sin(ax * 150 * f)
            # sub umar, spre subrat (partea de jos a manecii)
            if c.z < ARM_Z:
                off += A * 0.6 * ramp(ax, SH.x + 0.12, SH.x + 0.01) * math.sin(ph * 3 + ax * 45 * f)
        moves.append((v, v.normal.copy() * off))
    for v, d in moves:
        v.co += d
# haina mulata: punctele se trag spre corp (netezit), pastrand doar o parte din largime; unde corpul e scobit (intre
# sani, sub ei) punctul cel mai apropiat sare, deci se netezeste dupa fiecare pas si materialul ramane intins peste
if CFG.get("fit") is not None:
    for _ in range(3):
        moves = []
        for v in bm.verts:
            loc, nrm, _, _ = nearest(body_bvh, v.co)
            if loc is None:
                continue
            d = (v.co - loc).dot(nrm)
            m = clearance(v.co)
            if d > m:
                moves.append((v, nrm.normalized() * -((d - m) * (1 - CFG["fit"]) * 0.6)))
        for v, mv in moves:
            v.co += mv
        for _ in range(3):
            bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    push_smooth(clearance, iters=8)

folds()
push_smooth(clearance, iters=6)
if KIND == "tank":
    # (nu si pe sold: acolo, intre coapsa si burta, cel mai apropiat punct sare si ar face o cuta)
    push_smooth(lambda c: 0.004 if c.z > band_top + 0.1 else -1.0, iters=10, tree_=raw_bvh)
bm.to_mesh(g.data)
bm.free()

# mai putine varfuri (pentru web), INAINTE de taieturi: asa marginile taiate raman drepte
def decimate(ob, faces):
    dec = ob.modifiers.new("dec", "DECIMATE")
    dec.ratio = min(1.0, faces / max(1, len(ob.data.polygons)))
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.modifier_apply(modifier="dec")
decimate(g, CFG["faces"])

bm = bmesh.new()
bm.from_mesh(g.data)
def cut(co, no, **kw):
    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=no, **kw)
# o taietura dupa o functie continua f (f > 0 = se taie): fiecare margine pe care f schimba semnul se imparte exact
# unde f = 0, punctele noi se leaga in fiecare fata, apoi fetele de partea taiata se sterg. Marginea noua urmeaza
# curba exacta (ca bisect, dar pentru orice forma), fara zimti
def field_cut(f):
    val = {v: f(v.co) for v in bm.verts}
    for v in bm.verts:
        if abs(val[v]) < 1e-5:
            val[v] = -1e-5
    fresh = set()
    for e in list(bm.edges):
        a_, b_ = e.verts
        fa, fb = val[a_], val[b_]
        if (fa > 0) != (fb > 0):
            ne, nv = bmesh.utils.edge_split(e, a_, fa / (fa - fb))
            val[nv] = 0.0
            fresh.add(nv)
    for face in list({fc for v in fresh for fc in v.link_faces}):
        if not face.is_valid:
            continue
        loop = list(face.verts)
        idx = [i for i, v in enumerate(loop) if v in fresh]
        if len(idx) < 2:
            continue
        # fata poate fi taiata de doua ori (4 puncte noi): se leaga in perechi, in ordinea din jurul fetei, fiecare
        # pereche inchizand o bucata de partea taiata
        pairs = []
        for n_, i in enumerate(idx):
            if val[loop[(i + 1) % len(loop)]] > 0:
                j = idx[(n_ + 1) % len(idx)]
                pairs.append((loop[i], loop[j]))
        for a_, b_ in pairs:
            if a_ is b_ or any(e.other_vert(a_) is b_ for e in a_.link_edges):
                continue
            common = [fc for fc in a_.link_faces if b_ in fc.verts]
            if common:
                bmesh.ops.connect_verts(bm, verts=[a_, b_])
    bmesh.ops.delete(bm, geom=[fc for fc in bm.faces if sum(val[v] for v in fc.verts) > 0], context="FACES")
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    # bucatile mici ramase separate (insule) se sterg
    seen = set()
    for fc in list(bm.faces):
        if fc in seen:
            continue
        comp, stack = [], [fc]
        seen.add(fc)
        while stack:
            x = stack.pop()
            comp.append(x)
            for e in x.edges:
                for y in e.link_faces:
                    if y not in seen:
                        seen.add(y)
                        stack.append(y)
        if len(comp) < 40:
            bmesh.ops.delete(bm, geom=comp, context="FACES")
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    # gaurile mici (unde f abia trece de 0) se astupa; deschiderile adevarate au zeci de laturi
    bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=10)

# taieturile: tivul, mansetele (planuri drepte)
cut((0, 0, hem), (0, 0, 1), clear_inner=True)
if sleeves:
    for s in (1, -1):
        cut((s * CFG["cuff"], 0, 0), (s, 0, 0), clear_outer=True)

# gatul: un cilindru eliptic, putin inclinat (in fata mai jos)
neck_edge = []
rx, ry = [r_ * NECK_K for r_ in (CFG["neck"] or (0.07, 0.07))]
ncy = NECK.y - 0.012
tilt = math.radians(CFG["tilt"])
z0 = NECK.z - 0.035
def neck_frame(c):
    dz = c.z - z0
    dy = c.y - ncy
    return dy * math.cos(tilt) - dz * math.sin(tilt), dy * math.sin(tilt) + dz * math.cos(tilt)
if CFG["neck"]:
    # taiat exact pe elipsa (vezi field_cut), doar deasupra planului inclinat al gatului
    def neck_cut(c):
        ry_, rz_ = neck_frame(c)
        return min(1 - (c.x / rx) ** 2 - (ry_ / ry) ** 2, rz_ * 20)
    field_cut(neck_cut)
    for v in bm.verts:
        if v.is_boundary:
            ry_, rz_ = neck_frame(v.co)
            if rz_ > -0.01 and (v.co.x / rx) ** 2 + (ry_ / ry) ** 2 < 1.1:
                neck_edge.append(v)
    # inaltimea marginii netezita de-a lungul ei (in spate, intre trapezi, marginea ar cobori in V), iar corectia se
    # intinde lin pe haina din jur
    S = set(neck_edge)
    nb = {v: [e.other_vert(v) for e in v.link_edges if e.is_boundary and e.other_vert(v) in S] for v in neck_edge}
    z = {v: v.co.z for v in neck_edge}
    for _ in range(60):
        z = {v: (z[v] + sum(z[n] for n in nb[v]) / len(nb[v])) / 2 if nb[v] else z[v] for v in neck_edge}
    if neck_edge:
        kd = KDTree(len(neck_edge))
        for k, v in enumerate(neck_edge):
            kd.insert(v.co, k)
        kd.balance()
        delta = [z[v] - v.co.z for v in neck_edge]
        moves = []
        for v in bm.verts:
            _, k, d = kd.find(v.co)
            if d < 0.035:
                moves.append((v, delta[k] * (1 - d / 0.035) ** 2))
        for v, dz in moves:
            v.co.z += dz

# maioul, ca unul adevarat: bretele de ~4,5 cm pe mijlocul umarului (umarul ramane liber), subratul adanc pana la
# axila, decolteu rotund (in fata mai adanc, in spate mai sus). f > 0 = se taie: deasupra liniei decolteului /
# subratului, in afara bretelei
if KIND == "tank":
    def tank_cut(c):
        bx = abs(c.x) / U / SHOULDER_K
        by = (c.z - SOLE) / U
        back = ramp(c.y, -0.03, 0.03)
        sc, sw = 0.098, 0.026
        if bx < sc:
            line = 1.375 + 0.045 * back + 11.0 * bx * bx
        else:
            # la femei subratul e mai sus si mai strans: acopera sanii si pe laterala
            lo, out = (1.355, 0.16) if FEMALE else (1.30, 0.14)
            line = lo + (1.60 - lo) * max(0.0, min(1.0, (out - bx) / (out - sc)))
        return min(by - line, (abs(bx - sc) - sw / 2) * 3)
    field_cut(tank_cut)

# marginea gatului, reesantionata dupa unghi si netezita: un inel regulat pe care se cos gulerele (chiar daca
# taietura are mici zimti); marginea hainei se pune pe el
samples = None
ang = lambda p: math.atan2(p.x, -(p.y - ncy))
RN = 72
def ring_at(th):
    f = (th + math.pi) / (2 * math.pi) * RN
    k0 = int(math.floor(f)) % RN
    return samples[k0].lerp(samples[(k0 + 1) % RN], f - math.floor(f))
if neck_edge:
    ring = sorted(((ang(v.co), v.co.copy()) for v in neck_edge if v.is_valid), key=lambda t: t[0])
    sm = []
    for k in range(RN):
        th = -math.pi + 2 * math.pi * k / RN
        acc, wsum = Vector(), 0.0
        for a_, p_ in ring:
            d = abs((a_ - th + math.pi) % (2 * math.pi) - math.pi)
            if d < 0.35:
                w = (1 - d / 0.35) ** 2
                acc += p_ * w
                wsum += w
        sm.append(acc / wsum if wsum else None)
    if all(sm):
        # in fata, unde haina trece aproape tangent pe langa cilindrul gatului, taietura iese in zimti de cativa cm pe
        # inaltime (si odata cu ea si gulerul cusut pe inel, cu gauri prin care se vedea pielea): inaltimea se netezeste
        # de-a lungul inelului (doar ea: netezit cu totul, inelul s-ar strange)
        zs_ = [p_.z for p_ in sm]
        for _ in range(40):
            zs_ = [(zs_[k - 1] + 2 * zs_[k] + zs_[(k + 1) % RN]) / 4 for k in range(RN)]
        samples = [Vector((p_.x, p_.y, z_)) for p_, z_ in zip(sm, zs_)]
        for v in neck_edge:
            if v.is_valid:
                v.co = ring_at(ang(v.co))

# geaca si hanoracul cu fermoar: deschise in fata, o fasie verticala pe mijloc
if CFG["open"]:
    gap = CFG["open"]
    cut((gap, 0, 0), (1, 0, 0))
    cut((-gap, 0, 0), (1, 0, 0))
    # (pana sus, la gat: oprita la o inaltime, ramanea deasupra o bucata cu marginea de jos in zimti, sub guler)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().y < -0.02 and abs(f.calc_center_median().x) < gap], context="FACES")
    neck_edge = [v for v in neck_edge if v.is_valid]

# guler tricotat la gat (hanorac, tricou, bluza): o banda separata, cusuta peste marginea taiata (pe inelul netezit)
rib = None
if CFG["collar"] == "rib" and samples:
    N = RN
    high = 0.018 if KIND == "hoodie" else 0.012
    rb = bmesh.new()
    rows = []
    for p_ in samples:
        out = Vector((p_.x, p_.y - ncy, 0)).normalized()
        up = Vector((0, 0, 1))
        # profilul benzii: pe dinafara coboara peste haina, sus se indoaie, pe dinauntru coboara spre gat
        # (banda e prinsa de gat, haina de piept si umeri: cand capul si umerii se misca, gulerul se ridica putin; coboara
        # destul peste haina ca sa nu ramana o fanta sub el prin care se vede pielea)
        skirt = (0.016, 0.009) if KIND == "hoodie" else (0.018, 0.006)
        prof = [p_ - up * skirt[0] + out * skirt[1],
                p_ + out * 0.004,
                p_ + up * high * 0.6 + out * 0.001,
                p_ + up * high - out * 0.002,
                p_ + up * high * 0.8 - out * 0.007,
                p_ - out * 0.008]
        rows.append([rb.verts.new(q) for q in prof])
    for k in range(N):
        r0, r1 = rows[k], rows[(k + 1) % N]
        for j in range(len(r0) - 1):
            rb.faces.new((r0[j], r1[j], r1[j + 1], r0[j + 1]))
    rib = rb

bm.to_mesh(g.data)
bm.free()

# verificarea finala, dupa taieturi (aproape nimic nu se mai misca)
def push_out(ob, tree_, MIN):
    for v in ob.data.vertices:
        loc, nrm, idx, dist = nearest(tree_, v.co)
        if loc is None:
            continue
        m = MIN(v.co) if callable(MIN) else MIN
        d = (v.co - loc).dot(nrm)
        if d < m:
            v.co += nrm * (m - d)
push_out(g, body_bvh, clearance)
if KIND == "tank":
    push_out(g, raw_bvh, lambda c: 0.003 if c.z > band_top + 0.1 else -1.0)
# marginile taiate raman drepte: tivul la inaltimea lui, mansetele la locul lor
gb = bmesh.new()
gb.from_mesh(g.data)
for v in gb.verts:
    if not v.is_boundary:
        continue
    if abs(v.co.z - hem) < 0.02 and abs(v.co.x) < SH.x + 0.05:
        v.co.z = hem
    elif sleeves and abs(abs(v.co.x) - CFG["cuff"]) < 0.02:
        v.co.x = math.copysign(CFG["cuff"], v.co.x)
gb.to_mesh(g.data)
gb.free()

# maioul: marginile (decolteul, subratul) tivite cu o banda tricotata rotunjita, ca la unul adevarat
binding = None
if KIND == "tank":
    bb = bmesh.new()
    bb.from_mesh(g.data)
    bb.normal_update()
    unused = {e for e in bb.edges if e.is_boundary}
    loops = []
    while unused:
        e = unused.pop()
        loop = [e.verts[0], e.verts[1]]
        while True:
            nxt = [x for x in loop[-1].link_edges if x in unused]
            if not nxt:
                break
            unused.discard(nxt[0])
            w = nxt[0].other_vert(loop[-1])
            if w is loop[0]:
                break
            loop.append(w)
        loops.append(loop)
    out = bmesh.new()
    for loop in loops:
        n = len(loop)
        if n < 12 or sum(v.co.z for v in loop) / n < hem + 0.05:
            continue
        pts = [v.co.copy() for v in loop]
        for _ in range(4):
            pts = [(pts[i - 1] + pts[i] * 2 + pts[(i + 1) % n]) / 4 for i in range(n)]
        rings = []
        for i in range(n):
            t = (pts[(i + 1) % n] - pts[i - 1]).normalized()
            nn = loop[i].normal - t * loop[i].normal.dot(t)
            nn.normalize()
            bdir = t.cross(nn)
            inside = sum((f.calc_center_median() for f in loop[i].link_faces), Vector()) / max(1, len(loop[i].link_faces))
            if (inside - pts[i]).dot(bdir) < 0:
                bdir = -bdir
            ctr = pts[i] + bdir * 0.0035 + nn * 0.0012
            rings.append([out.verts.new(ctr + bdir * math.cos(q) * 0.006 + nn * math.sin(q) * 0.0022)
                          for q in [2 * math.pi * j / 6 for j in range(6)]])
        for i in range(n):
            r0, r1 = rings[i], rings[(i + 1) % n]
            for j in range(6):
                out.faces.new((r0[j], r1[j], r1[(j + 1) % 6], r0[(j + 1) % 6]))
    bb.free()
    binding = out

def garment_tree():
    g.data.update()
    return BVHTree.FromObject(g, bpy.context.evaluated_depsgraph_get())

# o plasa regulata proiectata pe haina (din fata sau din spate): conturul ei e neted, iar ea sta mereu deasupra
def patch(out, tree_, back, cx, cz, hx, hz, bump, n=18, trapezoid=None, taper=1.0):
    grid = []
    for i_ in range(n + 1):
        row = []
        for j_ in range(n + 1):
            a_ = -1 + 2 * i_ / n
            b_ = -1 + 2 * j_ / n
            if trapezoid:
                # (latimea sus, latimea jos): buzunarul e mai ingust sus
                v_ = (b_ + 1) / 2
                x = cx + a_ * (trapezoid[1] + (trapezoid[0] - trapezoid[1]) * v_)
                z = cz + b_ * hz
                r = max(abs(a_), abs(b_))
            else:
                # patratul intins pe un disc (elipsa); taper: cat de lata e jos fata de sus
                x = cx + hx * (taper + (1 - taper) * (b_ + 1) / 2) * a_ * math.sqrt(max(0.0, 1 - b_ * b_ / 2))
                z = cz + hz * b_ * math.sqrt(max(0.0, 1 - a_ * a_ / 2))
                r = math.hypot(a_ * math.sqrt(max(0.0, 1 - b_ * b_ / 2)), (z - cz) / hz)
            o = Vector((x, 1.0 if back else -1.0, z))
            hit, nrm, _, _ = tree_.ray_cast(o, Vector((0, -1.0 if back else 1.0, 0)))
            if hit is None:
                hit, nrm, _, _ = tree_.find_nearest(Vector((x, 0, z)))
            if nrm.y * (1 if back else -1) < 0:
                nrm = -nrm
            row.append(out.verts.new(hit + nrm * bump(a_, b_, r)))
        grid.append(row)
    for i_ in range(n):
        for j_ in range(n):
            f = [grid[i_][j_], grid[i_ + 1][j_], grid[i_ + 1][j_ + 1], grid[i_][j_ + 1]]
            out.faces.new(f if not back else f[::-1])

extras = []
if rib:
    extras.append(mesh_object(rib, "rib"))
if binding:
    extras.append(mesh_object(binding, "binding"))
# buzunarul cangur (hanoracul): o bucata cusuta peste fata, in relief, exact unde il umbreste si materialul
if KIND == "hoodie":
    pb = bmesh.new()
    patch(pb, garment_tree(), back=False, cx=0.0, cz=bz(1.1175), hx=0, hz=0.0675 * U,
          trapezoid=((0.125 - 0.135 * 0.12) * U, 0.125 * U), n=16,
          bump=lambda a, b, r: 0.004 + 0.005 * (1 - a * a) * (1 - b * b))
    extras.append(mesh_object(pb, "pocket"))

# geaca: clapele buzunarelor de la piept (unde le umbreste si materialul)
if KIND == "jacket":
    tree_ = garment_tree()
    pb = bmesh.new()
    for s in (1, -1):
        patch(pb, tree_, back=False, cx=s * 0.1125 * U, cz=bz(1.311), hx=0, hz=0.011 * U,
              trapezoid=(0.0375 * U, 0.0375 * U), n=8, bump=lambda a, b, r: 0.005 + 0.002 * (1 - a * a))
    extras.append(mesh_object(pb, "flaps"))

# fermoarul (geaca, hanoracul cu fermoar): o fasie in relief pe fiecare margine a deschiderii
if CFG["open"]:
    tree_ = garment_tree()
    zb = bmesh.new()
    gap = CFG["open"]
    zlo, zhi, rows = hem + 0.004, NECK.z - 0.07, 60
    for s in (1, -1):
        grid = []
        for r_ in range(rows + 1):
            z = zlo + (zhi - zlo) * r_ / rows
            row = []
            for x in (gap + 0.002, gap + 0.008, gap + 0.014):
                hit, nrm, _, _ = tree_.ray_cast(Vector((s * x, -1.0, z)), Vector((0, 1.0, 0)))
                if hit is None or hit.y > 0.0:
                    hit, nrm, _, _ = tree_.find_nearest(Vector((s * x, -0.2, z)))
                if nrm.y > 0:
                    nrm = -nrm
                row.append(zb.verts.new(hit + nrm * (0.0035 if x < gap + 0.01 else 0.002)))
            grid.append(row)
        for r_ in range(rows):
            for k in range(2):
                f = [grid[r_][k], grid[r_][k + 1], grid[r_ + 1][k + 1], grid[r_ + 1][k]]
                zb.faces.new(f if s > 0 else f[::-1])
    extras.append(mesh_object(zb, "zipper"))

# gulerul gecii: o banda care urca din gat si se intoarce in afara peste umeri, cu colturile ascutite in fata
if CFG["collar"] == "jacket":
    tree_ = garment_tree()
    cb = bmesh.new()
    N = 48
    ring = []
    for k in range(N + 1):
        a = -1 + 2 * k / N
        th = a * math.radians(150)
        front = max(0.0, -math.cos(th))
        e = ring_at(th) if samples else Vector((math.sin(th) * rx, ncy + math.cos(th) * ry, z0 - front * 0.035))
        out = Vector((e.x, e.y - ncy, 0)).normalized()
        base = e + out * 0.004 - Vector((0, 0, 0.004))
        upv = Vector((0, 0, 1))
        tip = max(0.0, (abs(a) - 0.78) / 0.22)
        top = base + upv * 0.032 - out * 0.006
        prof = [
            base,
            base + upv * 0.017 - out * 0.004,
            top,
            top + out * 0.012 + upv * 0.003,
            top + out * 0.025 - upv * 0.014,
            top + out * (0.034 + 0.012 * tip) - upv * (0.03 + 0.03 * tip),
        ]
        ring.append([cb.verts.new(q) for q in prof])
    for k in range(N):
        for j in range(len(ring[k]) - 1):
            cb.faces.new((ring[k][j], ring[k + 1][j], ring[k + 1][j + 1], ring[k][j + 1]))
    collar = mesh_object(cb, "collar")
    # partea intoarsa sta peste haina, nu prin ea
    for v in collar.data.vertices:
        loc, nrm, _, _ = tree_.find_nearest(v.co)
        d = (v.co - loc).dot(nrm)
        if d < 0.003:
            v.co += nrm * (0.003 - d)
    extras.append(collar)

if extras:
    g = join(extras, g)
    g.name = KIND

# gluga lasata pe spate (hanoracele), ca la un hanorac adevarat: marginea glugii (tivul cu snur, o banda plata)
# inconjoara gatul si se intalneste in fata, snururile atarna pe piept, iar gluga insasi sta turtita pe omoplati,
# cu cateva cute. Toate urmeaza suprafata hanoracului (proiectate pe ea)
hood = None
if KIND in ("hoodie", "zipup"):
    gbvh = garment_tree()
    hb = bmesh.new()
    opened = bool(CFG["open"])
    # la hanoracul cu fermoar marginea se opreste la fermoar; la cel inchis capetele se intalnesc in fata
    span = math.radians(128 if opened else 166)
    N, SEG = 64, 10
    path = []
    for k in range(N + 1):
        a = -1 + 2 * k / N
        th = a * span
        front = max(0.0, -math.cos(th))
        R = 0.03 - 0.012 * front
        p = Vector((math.sin(th) * (rx + R), ncy + math.cos(th) * (ry + R), z0 + 0.012 - 0.03 * front))
        loc, nrm, _, _ = gbvh.find_nearest(p)
        # banda plata: ~2,4 cm lata, ~1 cm groasa, subtiata la capete
        r = 0.012 * (1 - 0.45 * ramp(abs(a), 0.8, 1.0))
        path.append((loc + nrm * r * 0.5, nrm, r))
    rings = []
    for k, (c, n, r) in enumerate(path):
        t = (path[min(k + 1, N)][0] - path[max(k - 1, 0)][0]).normalized()
        u = (n - t * n.dot(t)).normalized()
        w = t.cross(u)
        rings.append([hb.verts.new(c + u * math.cos(q) * r * 0.45 + w * math.sin(q) * r)
                      for q in [2 * math.pi * j / SEG for j in range(SEG)]])
    for k in range(N):
        for j in range(SEG):
            hb.faces.new((rings[k][j], rings[k][(j + 1) % SEG], rings[k + 1][(j + 1) % SEG], rings[k + 1][j]))
    # capetele inchise
    for ring_ in (rings[0], rings[-1][::-1]):
        hb.faces.new(ring_[::-1])
    # snururile: din capetele marginii, atarna pe piept ~17 cm, cu capete (aglete) mai groase
    start = [path[3][0], path[N - 3][0]]
    for st in start:
        x0 = st.x
        pts_ = []
        L, M = 0.17, 26
        for m in range(M + 1):
            z = st.z - L * m / M
            x = x0 * (1 - 0.15 * m / M)
            hit, nrm, _, _ = gbvh.ray_cast(Vector((x, -1.0, z)), Vector((0, 1.0, 0)))
            if hit is None:
                hit, nrm, _, _ = gbvh.find_nearest(Vector((x, -0.3, z)))
            if nrm.y > 0:
                nrm = -nrm
            r = 0.0045 if m > M - 4 else 0.0028
            pts_.append((hit + nrm * (r + 0.003), nrm, r))
        cr = []
        for m, (c, n, r) in enumerate(pts_):
            t = (pts_[min(m + 1, M)][0] - pts_[max(m - 1, 0)][0]).normalized()
            u = (n - t * n.dot(t)).normalized()
            w = t.cross(u)
            cr.append([hb.verts.new(c + u * math.cos(q) * r + w * math.sin(q) * r) for q in [2 * math.pi * j / 6 for j in range(6)]])
        for m in range(M):
            for j in range(6):
                hb.faces.new((cr[m][j], cr[m][(j + 1) % 6], cr[m + 1][(j + 1) % 6], cr[m + 1][j]))
        hb.faces.new(cr[-1][::-1])
    # gluga pe spate: doua straturi de material turtite, late sus (cusute la gat), rotunjite jos, cu cute moi
    patch(hb, gbvh, back=True, cx=0.0, cz=NECK.z - 0.125, hx=0.16, hz=0.125, taper=0.42, n=24,
          bump=lambda a, b, r: 0.003 + max(0.0, 1 - r ** 4) ** 0.7 * (0.01 + 0.006 * (b + 1) / 2
                                + 0.003 * math.sin(a * 7.5 + b * 2.0) * (1 - abs(b))))
    hood = mesh_object(hb, "hood")

def finish(ob):
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.shade_smooth()
    # coordonate de textura (pentru tesatura)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.01)
    bpy.ops.object.mode_set(mode="OBJECT")

# greutatile: din cele mai apropiate puncte ale corpului, dar pe trunchi doar din trunchi
# (altfel flancul hainei de sub brat ar lua greutatile bratului si s-ar rupe cand bratul coboara)
def tree(idx):
    kd = KDTree(len(idx))
    for k, i in enumerate(idx):
        kd.insert(verts[i].co, i)
    kd.balance()
    return kd
all_idx = list(range(len(verts)))
torso_idx = [i for i in all_idx if part(i, TORSO | {"clavicle_l", "clavicle_r", "neck_01"}) > 0.5]
spine_idx = [i for i in all_idx if part(i, {"spine_02", "spine_03", "neck_01"}) > 0.5]
kd_all = tree(all_idx)
kd_torso = tree(torso_idx)
kd_spine = tree(spine_idx)

def skin(ob, only=None):
    groups = {}
    for v in ob.data.vertices:
        c = v.co
        torso = abs(c.x) < SH.x - 0.035 and c.z < SH.z - 0.03
        kd = only or (kd_torso if torso else kd_all)
        near = kd.find_n(c, 6)
        acc = {}
        for co, i, d in near:
            w = 1.0 / (d + 0.005) ** 2
            for n, x in W[i].items():
                # din picioare, doar coapsa (soldul se misca cu ea); netezite mai jos, ca tivul sa nu se zimteasca
                if n.startswith(("calf", "foot", "ball")):
                    continue
                acc[n] = acc.get(n, 0.0) + x * w
        if not acc:
            acc = {"pelvis": 1.0}
        best = sorted(acc.items(), key=lambda kv: -kv[1])[:4]
        s = sum(x for _, x in best) or 1
        for n, x in best:
            if n not in groups:
                groups[n] = ob.vertex_groups.new(name=n)
            groups[n].add([v.index], x / s, "REPLACE")
    bpy.ops.object.mode_set(mode="WEIGHT_PAINT")
    # netezite mult: punctele vecine (mai ales pe tiv, pe sold) se misca la fel, deci marginile raman drepte in orice poza
    bpy.ops.object.vertex_group_smooth(group_select_mode="ALL", factor=0.5, repeat=14)
    bpy.ops.object.vertex_group_limit_total(group_select_mode="ALL", limit=4)
    bpy.ops.object.vertex_group_normalize_all(group_select_mode="ALL", lock_active=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    ob.parent = arm
    am = ob.modifiers.new("Armature", "ARMATURE")
    am.object = arm
    mat = bpy.data.materials.new("Garment")
    ob.data.materials.append(mat)

finish(g)
skin(g)
if hood:
    finish(hood)
    # gluga sta pe spate: o misca doar coloana si gatul
    skin(hood, kd_spine)
print("GARMENT", KIND, "verts", len(g.data.vertices), "faces", len(g.data.polygons), "hood", len(hood.data.vertices) if hood else 0)

bpy.data.objects.remove(body, do_unlink=True)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", use_selection=True, export_skins=True,
                          export_animations=False, export_morph=False, export_materials="PLACEHOLDER")
print("WROTE", OUT)
