# frizura cu carare intr-o parte pentru femei: par drept, lins pe cap, cu cararea pe partea dreapta, care cade pana sub
# umeri (in fata pe piept, in spate pe spate). Pachetul de modele nu are asa ceva, deci se construieste aici:
#  - suvitele pornesc din capatul din fata al cararii si se intind peste cap ca meridianele unui glob (axa globului
#    trece prin capatul cararii): spre spate peste crestet, spre lateral peste tample; cararea e meridianul care merge
#    drept inapoi, deci parul se desparte acolo in doua, ca la o carare adevarata
#  - fiecare suvita urmeaza capul pana unde capul nu mai coboara (cel mai lat punct), apoi cade drept in jos
#  - sub barbie suvitele se asaza peste umeri (drape.py); intre cele din fata si cele din spate parul se desparte
# Rulare (Blender 4+/5), din folderul proiectului:
#   blender -b --python scripts/hair/sidepart.py -- public/characters/body_female.glb ORIGINAL_hair_simpleparted.glb public/characters/hair_sidepart_female.glb
# (din frizura originala se ia doar materialul, ca parul sa aiba aceeasi culoare de baza)
import bpy, bmesh, sys, os, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from drape import Drape, body_tree, body_weights, garment_trees, ramp

argv = sys.argv[sys.argv.index("--") + 1:]
BODY, MATSRC, OUT = argv[0], argv[1], argv[2]
BOTTOM = float(os.environ.get("BOTTOM", "1.27"))
N = 208  # suvite (coloane) in jurul capului
M = 64  # randuri de-a lungul unei suvite

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=BODY)
arm = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
body = [o for o in bpy.data.objects if o.type == "MESH" and "superhero" in o.name.lower()][0]
eyes = [o for o in bpy.data.objects if o.type == "MESH" and o.name.lower().startswith("eyes")][0]
HEAD = arm.data.bones["Head"].head_local.copy()
NECK = arm.data.bones["neck_01"].head_local.copy()
EYE_Z = sum((eyes.matrix_world @ v.co).z for v in eyes.data.vertices) / len(eyes.data.vertices)

# capul, ca invelis convex netezit (fara gauri la urechi si la ochi: parul trece peste ele)
groups = {g.index: g.name for g in body.vertex_groups}
hb = bmesh.new()
for v in body.data.vertices:
    w = sum(g.weight for g in v.groups if groups[g.group] == "Head")
    if w > 0.5:
        hb.verts.new(body.matrix_world @ v.co)
bmesh.ops.convex_hull(hb, input=hb.verts)
bmesh.ops.delete(hb, geom=[v for v in hb.verts if not v.link_faces], context="VERTS")
bmesh.ops.triangulate(hb, faces=hb.faces)
for _ in range(3):
    bmesh.ops.subdivide_edges(hb, edges=[e for e in hb.edges if e.calc_length() > 0.012], cuts=1, use_grid_fill=True)
    bmesh.ops.triangulate(hb, faces=hb.faces)
for _ in range(8):
    bmesh.ops.smooth_vert(hb, verts=hb.verts, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
hb.normal_update()
hull = BVHTree.FromBMesh(hb)
lo = Vector((min(v.co.x for v in hb.verts), min(v.co.y for v in hb.verts), min(v.co.z for v in hb.verts)))
hi = Vector((max(v.co.x for v in hb.verts), max(v.co.y for v in hb.verts), max(v.co.z for v in hb.verts)))
C = (lo + hi) / 2
C.z = EYE_Z + 0.01


def hairline(c):
    # linia parului (ca in joc, markScalp): pe frunte sus, pe laterale coboara spre urechi
    dx = abs(c.x - HEAD.x)
    dz = -(c.y - HEAD.y)
    front = 0.072 if dx < 0.04 else (0.072 - ((dx - 0.04) / 0.02) * 0.03 if dx < 0.06 else 0.042)
    if dz > 0.05:
        return front
    if dz > -0.03:
        return 0.022 + ((dz + 0.03) / 0.08) * (front - 0.022)
    return -1.0


SLACK = float(os.environ.get("SLACK", "0.012"))


def on_face(c):
    # doar in fata urechii (deasupra si in spatele ei parul lung cade peste ureche)
    # (cu putin sub linia din joc: marginea parului, subtiata, acopera linia, fara dunga de piele intre ele)
    return -(c.y - HEAD.y) > 0.02 and c.z - EYE_Z < hairline(c) - SLACK


def hull_at(d):
    hit, nrm, _, _ = hull.ray_cast(C + d * 0.4, -d, 0.5)
    if hit is not None and nrm.dot(hit - C) < 0:
        nrm = -nrm
    return hit, nrm


# capatul din fata al cararii: pe partea dreapta a personajului (in Blender fata e -y, dreapta personajului e -x)
PART_X = HEAD.x - 0.03
# (pe frunte, chiar deasupra liniei parului: se cauta urcand)
for q in range(200):
    P, _ = hull_at((Vector((PART_X, HEAD.y - 0.2, EYE_Z + 0.002 * q)) - C).normalized())
    if P is not None and P.z - EYE_Z > hairline(P) - SLACK + 0.004:
        break
A = (P - C).normalized()
E1 = A.cross(Vector((0, 0, 1))).normalized()
E2 = A.cross(E1).normalized()
# meridianul care merge drept inapoi peste cap (cararea)
back = Vector((0, 1, 0.35))
a_part = math.atan2((back - A * back.dot(A)).dot(E2), (back - A * back.dot(A)).dot(E1))


def thick(phi, da):
    # parul e lins: ~6 mm peste cap; pe carare se desparte (santul cararii), langa ea e putin mai bogat
    part = math.exp(-((da * math.sin(phi) * 0.1) / 0.004) ** 2) * (1 - ramp(phi, 0.9, 1.3))
    beside = math.exp(-((da * math.sin(phi) * 0.1) / 0.02) ** 2) * (1 - ramp(phi, 0.9, 1.4))
    return 0.009 + 0.004 * beside - 0.008 * part


cols = []
for j in range(N):
    a = a_part + math.pi + 2 * math.pi * (j + 0.5) / N  # incepe in fata (pe frunte), trece prin spate
    da = (a - a_part + math.pi) % (2 * math.pi) - math.pi
    side = math.cos(a) * E1 + math.sin(a) * E2
    pts = []
    face = False
    rel = None
    steps = 360
    for s in range(1, steps):
        phi = math.pi * s / steps
        d = math.cos(phi) * A + math.sin(phi) * side
        hit, nrm = hull_at(d)
        if hit is None:
            continue
        if on_face(hit):
            face = True
            break
        pts.append(hit + nrm * thick(phi, da))
        # cel mai lat punct: de aici capul intra spre interior, parul cade drept
        if nrm.z < -0.02 and phi > 0.5:
            rel = pts[-1]
            break
    if os.environ.get("DBG") and j % 16 == 0:
        print("COL", j, round(da, 2), "face", face, "rel", rel, "n", len(pts), "phi", round(phi, 2), "last", hit, nrm)
    if face or rel is None or len(pts) < 4:
        cols.append(None)
        continue
    cols.append((a, pts))

# coloanele pastrate: un singur arc in jurul capului, de la o tampla la alta, prin spate
keep = [j for j in range(N) if cols[j] is not None]
if os.environ.get("DBG"):
    print("C", C, "P", P, "A", A, "EYE", EYE_Z, "HEAD", HEAD)
print("SIDEPART columns kept", len(keep), "of", N)
# despartirea fata / spate: cate o parte de fiecare parte a fetei (cate ~un sfert din par) cade in fata, pe piept
FRONT = float(os.environ.get("FRONT", "0.24"))
bm = bmesh.new()
grid = {}
info = {}
for j in keep:
    a, pts = cols[j]
    da = (a - a_part + math.pi) % (2 * math.pi) - math.pi
    # varfurile: suvitele nu sunt taiate perfect drept, unele sunt cu 1-3 cm mai scurte
    tip = BOTTOM + 0.012 * (1 + math.sin(a * 23.0 + 1.3)) + 0.008 * (1 + math.sin(a * 57.0))
    rel = pts[-1]
    poly = [P.copy()] + pts + [Vector((rel.x, rel.y, z)) for z in
                               [rel.z - (rel.z - tip) * (q + 1) / 40 for q in range(40)]]
    L = [0.0]
    for i in range(1, len(poly)):
        L.append(L[-1] + (poly[i] - poly[i - 1]).length)
    frac = keep.index(j) / (len(keep) - 1)
    front = frac < FRONT or frac > 1 - FRONT
    for i in range(M + 1):
        t = L[-1] * i / M
        k = max(1, next((q for q in range(1, len(L)) if L[q] >= t), len(L) - 1))
        f = (t - L[k - 1]) / max(1e-9, L[k] - L[k - 1])
        co = poly[k - 1].lerp(poly[k], f)
        grid[(j, i)] = bm.verts.new(co)
        info[grid[(j, i)]] = (a, i / M, front, co.z < rel.z - 0.001, frac)

# suvitele: santuri intre ele (pe cap mai fine, pe lungime mai adanci), varfurile se subtiaza
bm.verts.ensure_lookup_table()
for v, (a, t, front, drop, frac) in info.items():
    # spre fata si spre capatul cararii parul se subtiaza pana la piele (fara treapta pe frunte)
    if not drop:
        edge = max(1 - ramp(min(frac, 1 - frac), 0.0, 0.1), 1 - ramp(t, 0.0, 0.06))
        v.co -= (v.co - C).normalized() * 0.008 * edge
    w = a * 26.0 + 0.6 * math.sin(a * 7.0 + t * 3.0)
    g = 1 - abs(math.sin(w)) ** 0.5
    g2 = 1 - abs(math.sin(a * 71.0 + 1.7)) ** 0.7
    depth = 0.0012 + 0.0028 * ramp(t, 0.15, 0.5)
    # spre interior: dinspre axa capului (pe cap) sau orizontal, dinspre mijloc (pe lungime)
    if drop:
        n = Vector((v.co.x - C.x, v.co.y - C.y, 0)).normalized()
    else:
        n = (v.co - C).normalized()
    v.co -= n * (depth * g + 0.0008 * g2)

# peste ce cade: TOPS = fisierele hainelor, despartite prin virgula (parul se aseaza peste cea mai voluminoasa si ia
# oasele ei, vezi drape.py). Doua variante: peste maiou, si peste hainele groase (tricou, bluza, hanorac, geaca)
TOPS = [t for t in os.environ.get("TOPS", "").split(",") if t]
drape = Drape([body_tree(body, smooth=1, inflate=0.002)] + garment_trees(TOPS), top=NECK.z + 0.01, clear=float(os.environ.get("CLEAR", "0.016")))
for v, (a, t, front, drop, frac) in info.items():
    v.co = drape.apply(v.co, front)

for x in range(len(keep) - 1):
    j0, j1 = keep[x], keep[x + 1]
    if j1 != j0 + 1:
        continue
    for i in range(M):
        q = [grid[(j0, i)], grid[(j1, i)], grid[(j1, i + 1)], grid[(j0, i + 1)]]
        # intre parul din fata si cel din spate se desparte, de sub barbie in jos
        if info[q[0]][2] != info[q[1]][2] and min(v.co.z for v in q) < NECK.z + 0.04:
            continue
        if len({v for v in q}) < 3:
            continue
        try:
            bm.faces.new(q)
        except ValueError:
            pass
bmesh.ops.remove_doubles(bm, verts=[grid[(j, 0)] for j in keep], dist=1e-5)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
# usor netezit pe lungime (unde suvita se indoaie peste umar), apoi inca o asezare
low = [v for v in bm.verts if v.co.z < NECK.z + 0.03 and not v.is_boundary]
for _ in range(2):
    bmesh.ops.smooth_vert(bm, verts=low, factor=0.4, use_axis_y=True)
for v in bm.verts:
    if v in info:
        v.co = drape.apply(v.co, info[v][2])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
# fetele trebuie sa fie spre exterior (dinspre cap)
out = sum(((f.calc_center_median() - C).normalized().dot(f.normal) for f in bm.faces), 0.0)
if out < 0:
    bmesh.ops.reverse_faces(bm, faces=bm.faces)

mesh = bpy.data.meshes.new("HairSidePart")
bm.to_mesh(mesh)
bm.free()
ob = bpy.data.objects.new("Hair_SidePart", mesh)
bpy.context.scene.collection.objects.link(ob)
for p in mesh.polygons:
    p.use_smooth = True
# grosime: parul are si o parte dinauntru (se vede pe sub suvite, la varfuri, cand capul se intoarce)
sol = ob.modifiers.new("Solidify", "SOLIDIFY")
sol.thickness = 0.003
sol.offset = -1
bpy.context.view_layer.objects.active = ob
ob.select_set(True)
bpy.ops.object.modifier_apply(modifier=sol.name)

# materialul: culoarea de baza a frizurii originale, dintr-o bucata uniforma a texturii (ca in back.py); suvitele
# le dau santurile din geometrie
existing = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=MATSRC)
src_hair = [o for o in bpy.data.objects if o not in existing and o.type == "MESH" and o.name.startswith("Hair")][0]
src = src_hair.data.materials[0]
mat = bpy.data.materials.new("MI_Hair_1_SidePart")
mat.use_nodes = True
bsdf = mat.node_tree.nodes["Principled BSDF"]
base = next(n.image for n in src.node_tree.nodes if n.type == "TEX_IMAGE" and n.image and "Base" in n.image.name)
tex = mat.node_tree.nodes.new("ShaderNodeTexImage")
tex.image = base
mat.node_tree.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
bsdf.inputs["Roughness"].default_value = 0.7
mesh.materials.append(mat)
uv = mesh.uv_layers.new(name="UVMap")
for poly in mesh.polygons:
    for li in poly.loop_indices:
        c = mesh.vertices[mesh.loops[li].vertex_index].co
        uv.data[li].uv = (0.590 + 0.002 * math.atan2(c.x - C.x, c.y - C.y), 0.066 + 0.01 * (c.z - EYE_Z))
for o in list(bpy.data.objects):
    if o in existing and o not in (arm, body, ob):
        bpy.data.objects.remove(o, do_unlink=True)
for o in list(bpy.data.objects):
    if o not in existing:
        bpy.data.objects.remove(o, do_unlink=True)

ob.parent = arm
ob.modifiers.new("Armature", "ARMATURE").object = arm
body_weights(ob, body, {"neck_01", "spine_03", "spine_02", "clavicle_l", "clavicle_r"}, HEAD.z + 0.02, HEAD.z + 0.08)
bpy.data.objects.remove(body, do_unlink=True)
print("SIDEPART verts", len(mesh.vertices), "faces", len(mesh.polygons))
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", use_selection=True, export_skins=True,
                          export_animations=False, export_morph=False)
print("WROTE", OUT)
