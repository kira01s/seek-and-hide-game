# parul lung pentru femei, pana sub umeri: modelul original (hair_long, un bob din suvite separate) se termina la
# barbie. Suvitele se lungesc in jos, apoi se asaza peste umeri (cele din fata pe piept, cele din spate pe spate; vezi
# drape.py). Rulare (Blender 4+/5), din folderul proiectului:
#   blender -b --python scripts/hair/long.py -- public/characters/body_female.glb ORIGINAL_hair_long.glb public/characters/hair_long_female.glb
import bpy, bmesh, sys, os
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from drape import Drape, body_tree, body_weights, garment_trees, ramp

argv = sys.argv[sys.argv.index("--") + 1:]
BODY, HAIR, OUT = argv[0], argv[1], argv[2]
# pana unde ajunge: sub umeri, la jumatatea pieptului
BOTTOM = float(os.environ.get("BOTTOM", "1.27"))

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=BODY)
arm = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
body = [o for o in bpy.data.objects if o.type == "MESH" and "superhero" in o.name.lower()][0]
existing = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=HAIR)
hair = [o for o in bpy.data.objects if o not in existing and o.type == "MESH" and o.name.startswith("Hair")][0]
HEAD = arm.data.bones["Head"].head_local.copy()
NECK = arm.data.bones["neck_01"].head_local.copy()

bm = bmesh.new()
bm.from_mesh(hair.data)
bm.transform(hair.matrix_world)
# varfurile suvitelor de bob se intorc spre gat (ultimii ~4 cm sunt aproape orizontali). Lungite si asezate pe piept,
# ar fi un carlig cu fata in jos, in umbra: pete negre pe piept. Carligul (ultimii 3,5 cm si bucatile orizontale de
# deasupra) se scoate, suvita se termina drept
bm.normal_update()
low0 = min(v.co.z for v in bm.verts)
curl = [f for f in bm.faces if f.calc_center_median().z < low0 + 0.035 or f.calc_center_median().z < low0 + 0.045 and abs(f.normal.z) > 0.35]
bmesh.ops.delete(bm, geom=curl, context="FACES")
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
# ce a ramas desprins de suvita (bucatele din carlig, intre fete orizontale) atarna singur sub varf: se scoate
pos = {}
for v in bm.verts:
    pos.setdefault(tuple(round(c, 4) for c in v.co), []).append(v)
seen = set()
for v in list(bm.verts):
    if v in seen:
        continue
    comp, stack = [], [v]
    seen.add(v)
    while stack:
        x = stack.pop()
        comp.append(x)
        for o in [e.other_vert(x) for e in x.link_edges] + pos[tuple(round(c, 4) for c in x.co)]:
            if o not in seen:
                seen.add(o)
                stack.append(o)
    if max(x.co.z for x in comp) < low0 + 0.05:
        bmesh.ops.delete(bm, geom=comp, context="VERTS")
# suvitele de bob sunt late (3-4 cm) si taiate drept: lungite de 2,5 ori ar fi niste panglici late, ca niste placi pe
# piept. Jos, unde suvitele se despart, fiecare se ingusteaza spre varf (spre mijlocul ei, la fiecare inaltime)
TAPER = float(os.environ.get("TAPER", "0.07"))  # cat de sus incepe (inainte de lungire)
low = min(v.co.z for v in bm.verts)
zone = [v for v in bm.verts if v.co.z < low + TAPER]
# varfurile din acelasi loc (cusaturile modelului) sunt aceeasi suvita
at = {}
for v in zone:
    at.setdefault(tuple(round(c, 4) for c in v.co), []).append(v)
lock, n = {}, 0
for v in zone:
    if v in lock:
        continue
    stack = [v]
    lock[v] = n
    while stack:
        x = stack.pop()
        near = [e.other_vert(x) for e in x.link_edges] + at[tuple(round(c, 4) for c in x.co)]
        for o in near:
            if o not in lock and o.co.z < low + TAPER:
                lock[o] = n
                stack.append(o)
    n += 1
mid = {}
for v, i in lock.items():
    key = (i, int((v.co.z - low) / 0.006))
    s = mid.setdefault(key, [Vector(), 0])
    s[0] += v.co
    s[1] += 1
for v, i in lock.items():
    s = mid[(i, int((v.co.z - low) / 0.006))]
    c = s[0] / s[1]
    t = 0.75 * ramp(low + TAPER - v.co.z, 0.0, TAPER)
    v.co.x += (c.x - v.co.x) * t
    v.co.y += (c.y - v.co.y) * t
print("TAPER locks", n)
# lungirea: de la inaltimea ochilor in jos suvitele se intind (pe verticala; latimea ramane, deci si forma lor)
z0 = HEAD.z + 0.11
low = min(v.co.z for v in bm.verts)
k = (z0 - BOTTOM) / (z0 - low)
for v in bm.verts:
    if v.co.z < z0:
        v.co.z = z0 - (z0 - v.co.z) * k

# fiecare punct cade in fata sau in spate dupa unde e (suvitele atarna drept, deci toata suvita merge la fel; capacul
# frizurii e legat de suvite, deci nu se poate decide pe bucati)
# peste ce cade: TOPS = fisierele hainelor, despartite prin virgula (parul se aseaza peste cea mai voluminoasa si ia
# oasele ei, vezi drape.py). Doua variante: peste maiou, si peste hainele groase (tricou, bluza, hanorac, geaca)
TOPS = [t for t in os.environ.get("TOPS", "").split(",") if t]
drape = Drape([body_tree(body, smooth=1, inflate=0.002)] + garment_trees(TOPS), top=NECK.z + 0.01, clear=float(os.environ.get("CLEAR", "0.016")))
split = NECK.y + float(os.environ.get("SPLIT", "0.015"))
side = {v: v.co.y < split for v in bm.verts}


# fata dinauntru a fiecarei suvite (intoarsa spre corp: spre spate pentru cele din fata, spre fata pentru cele din
# spate), din forma de dinainte de asezare
bm.normal_update()
inner = {v: (v.normal.y > 0.2) if side[v] else (v.normal.y < -0.2) for v in bm.verts}


def lay():
    for v in bm.verts:
        v.co = drape.apply_layered(v.co, side[v], inner[v])


lay()
# o netezire usoara a partii asezate (unde suvita se indoaie peste clavicula), apoi inca o asezare
low_verts = [v for v in bm.verts if v.co.z < NECK.z + 0.03]
for _ in range(2):
    bmesh.ops.smooth_vert(bm, verts=low_verts, factor=0.4, use_axis_y=True)
lay()

import os as _o
if _o.environ.get("DBG"):
    print("MW", hair.matrix_world)
    for v in bm.verts:
        if v.co.z < 1.33 and side[v] and abs(v.co.x) < 0.13:
            print("DBG", tuple(round(x, 3) for x in v.co), drape.limit(v.co.x, v.co.z, True), drape.surface(v.co.x, v.co.z, True))
            break
bm.transform(hair.matrix_world.inverted())
bm.to_mesh(hair.data)
bm.free()
hair.data.update()

# pe scheletul corpului (acelasi ca al frizurii), cu greutati noi pentru partea de sub barbie
for o in list(bpy.data.objects):
    if o.type == "ARMATURE" and o is not arm:
        bpy.data.objects.remove(o, do_unlink=True)
hair.parent = arm
for m in hair.modifiers:
    if m.type == "ARMATURE":
        m.object = arm
if not any(m.type == "ARMATURE" for m in hair.modifiers):
    hair.modifiers.new("Armature", "ARMATURE").object = arm
body_weights(hair, body, {"neck_01", "spine_03", "spine_02", "clavicle_l", "clavicle_r"}, HEAD.z + 0.02, HEAD.z + 0.08)
for o in list(bpy.data.objects):
    if o.type == "MESH" and o is not hair:
        bpy.data.objects.remove(o, do_unlink=True)
print("LONGHAIR verts", len(hair.data.vertices), "stretch", round(k, 2))
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", use_selection=True, export_skins=True,
                          export_animations=False, export_morph=False)
print("WROTE", OUT)
