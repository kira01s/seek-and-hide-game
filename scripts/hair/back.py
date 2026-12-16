# parul de pe ceafa si de pe laterale pentru frizura cu carare (hair_simpleparted): modelul original e doar bucata de
# deasupra (se termina la nivelul ochilor), deci in spate capul ramanea chel. Aici se construieste un strat de suvite
# peste scalp, din spatele tamplelor pana la linia parului de pe ceafa, care se subtiaza spre margine (ca o tunsoare
# scurta), cu acelasi material si aceleasi oase ca restul frizurii. Rulare (Blender 4+/5), din folderul proiectului:
#   blender -b --python scripts/hair/back.py -- public/characters/body_male.glb ORIGINAL_hair_simpleparted.glb public/characters/hair_simpleparted_male.glb
# (la femei cararea e o frizura lunga, vezi sidepart.py)
# (frizura e facuta pe capul barbatului; pentru femeie capul ei se muta pe osul capului din frizura, iar stratul se
# construieste pe el: capul femeii e putin mai inalt fata de os, si un strat facut pe capul barbatului ar intra in el)
import bpy, bmesh, sys, math
from mathutils import Vector
from mathutils.kdtree import KDTree

argv = sys.argv[sys.argv.index("--") + 1:]
BODY, HAIR, OUT = argv[0], argv[1], argv[2]

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=HAIR)
hair_arm = bpy.data.objects["Armature"]
hair_arm.name = "HairArmature"
hair = [o for o in bpy.data.objects if o.type == "MESH" and o.name.startswith("Hair")][0]
for o in list(bpy.data.objects):
    if o not in (hair_arm, hair):
        bpy.data.objects.remove(o, do_unlink=True)
existing = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=BODY)
body = [o for o in bpy.data.objects if o not in existing and o.type == "MESH" and "superhero" in o.name.lower()][0]
body_arm = [o for o in bpy.data.objects if o not in existing and o.type == "ARMATURE"][0]
delta = hair_arm.data.bones["Head"].head_local - body_arm.data.bones["Head"].head_local
for v in body.data.vertices:
    v.co += delta
for o in list(bpy.data.objects):
    if o not in existing and o is not body:
        bpy.data.objects.remove(o, do_unlink=True)

HEAD = hair_arm.data.bones["Head"].head_local.copy()
# ochii, fata de osul capului (ca in joc: EYES_FROM_HEAD; in Blender "in fata" e -y)
EYE_Z = HEAD.z + 0.075
groups = {g.index: g.name for g in body.vertex_groups}
verts = body.data.vertices


def head_weight(v):
    return sum(g.weight for g in v.groups if groups[g.group] in ("Head", "neck_01") and g.weight > 0)


def hairline(c):
    # aceeasi linie a parului ca in joc (markScalp): pe laterale deasupra urechilor, in spate la nivelul lobului urechii
    dx = abs(c.x - HEAD.x)
    dz = -(c.y - HEAD.y)
    front = 0.07 if dx < 0.04 else (0.07 - ((dx - 0.04) / 0.02) * 0.03 if dx < 0.06 else 0.04)
    if dz > 0.05:
        return front
    if dz > -0.03:
        return 0.022 + ((dz + 0.03) / 0.08) * (front - 0.022)
    # pe ceafa linia e rotunjita: mai jos pe mijloc, urca spre urechi
    nape = -0.04 - 0.016 * max(0.0, 1 - (dx / 0.06) ** 2)
    if dz > -0.06:
        return nape + ((dz + 0.06) / 0.03) * (0.022 - nape)
    return nape


def ear(c):
    dx = abs(c.x - HEAD.x)
    dz = -(c.y - HEAD.y)
    up = c.z - EYE_Z
    return dx > 0.068 and -0.05 < up < 0.038 and -0.065 < dz < 0.035


def smooth(x, a, b):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


# scalpul: fetele capului de deasupra liniei parului, de la tample inapoi (in fata e deja frizura)
bm = bmesh.new()
bm.from_mesh(body.data)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
keep = set()
for f in bm.faces:
    ok = True
    for v in f.verts:
        c = v.co
        up = c.z - EYE_Z
        dz = -(c.y - HEAD.y)
        if up < hairline(c) - 0.03 or dz > 0.035 or ear(c) or c.z < EYE_Z - 0.12:
            ok = False
            break
    if ok:
        keep.add(f)
bmesh.ops.delete(bm, geom=[f for f in bm.faces if f not in keep], context="FACES")
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
# mai fin si rotunjit (capul e facut din putine fete)
for _ in range(2):
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=1, use_grid_fill=True)
inner = [v for v in bm.verts if not v.is_boundary]
for _ in range(3):
    bmesh.ops.smooth_vert(bm, verts=inner, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)

# marginea de jos taiata exact pe linia parului (altfel ar urma fetele capului, in trepte): fiecare margine pe care
# linia o traverseaza se imparte exact unde o traverseaza, apoi se sterge ce e dedesubt
def field_cut(f):
    val = {v: f(v.co) for v in bm.verts}
    for v in bm.verts:
        if abs(val[v]) < 1e-6:
            val[v] = -1e-6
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
        vs = [v for v in face.verts if v in fresh]
        if len(vs) == 2 and not any(e.other_vert(vs[0]) is vs[1] for e in vs[0].link_edges):
            bmesh.ops.connect_verts(bm, verts=vs)
    bmesh.ops.delete(bm, geom=[fc for fc in bm.faces if sum(val[v] for v in fc.verts) > 0], context="FACES")
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")


field_cut(lambda c: (hairline(c) - 0.004) - (c.z - EYE_Z))
bm.normal_update()

# grosimea: ~1,3 cm pe crestet si pe ceafa sus, spre linia parului scade pana aproape de piele (tunsoare scurta, fara
# margine); suvitele: santuri care coboara din crestet spre ceafa si spre urechi, cu varfurile putin ondulate
for v in bm.verts:
    c = v.co
    up = c.z - EYE_Z
    line = hairline(c)
    dz = -(c.y - HEAD.y)
    th = math.atan2(c.x - HEAD.x, c.y - HEAD.y)
    k = smooth(up, line - 0.006, line + 0.05)
    # spre tample (unde incepe frizura de sus) stratul se subtiaza: dedesubtul ei
    k *= 1 - 0.6 * smooth(dz, -0.01, 0.035)
    warp = th * 26 + math.sin(up * 60 + th * 3) * 0.9 + math.sin(up * 23 - th * 7) * 0.5
    lock = abs(math.sin(warp / 2))
    groove = 0.0065 * (1 - lock ** 0.45)
    t = 0.0015 + 0.0125 * k - groove * (0.3 + 0.7 * k)
    v.co += v.normal * t

shell = bpy.data.meshes.new("HairBack")
bm.to_mesh(shell)
bm.free()
ob = bpy.data.objects.new("Hair_SimpleParted_Back", shell)
bpy.context.scene.collection.objects.link(ob)
for p in shell.polygons:
    p.use_smooth = True

# coordonate pe textura frizurii: o bucata uniforma din ea, cu tonul mediu al frizurii (textura e facuta din pete mari,
# care pe ceafa ar arata ca un camuflaj); suvitele le dau santurile din geometrie
uv = shell.uv_layers.new(name="UVMap")
for poly in shell.polygons:
    for li in poly.loop_indices:
        c = shell.vertices[shell.loops[li].vertex_index].co
        th = math.atan2(c.x - HEAD.x, c.y - HEAD.y)
        uv.data[li].uv = (0.590 + 0.002 * th, 0.066 + 0.02 * (c.z - EYE_Z))
# materialul: aceeasi culoare de baza ca frizura, dar fara harta de relief (pe coordonatele de aici ar face pete mari);
# relieful il dau suvitele. Numele contine "Hair": jocul il vopseste in culoarea parului ca pe restul frizurii
src = hair.data.materials[0]
mat = bpy.data.materials.new("MI_Hair_1_Back")
mat.use_nodes = True
bsdf = mat.node_tree.nodes["Principled BSDF"]
base = next(n.image for n in src.node_tree.nodes if n.type == "TEX_IMAGE" and n.image and "Base" in n.image.name)
tex = mat.node_tree.nodes.new("ShaderNodeTexImage")
tex.image = base
mat.node_tree.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
bsdf.inputs["Roughness"].default_value = 0.8
shell.materials.append(mat)

# greutatile: din cel mai apropiat punct al capului (capul si gatul)
kd = KDTree(len(verts))
for v in verts:
    kd.insert(v.co, v.index)
kd.balance()
vg = {}
for v in shell.vertices:
    acc = {}
    for co, i, d in kd.find_n(v.co, 4):
        w = 1.0 / (d + 0.003) ** 2
        for g in verts[i].groups:
            if g.weight > 0.001:
                n = groups[g.group]
                acc[n] = acc.get(n, 0) + g.weight * w
    tot = sum(acc.values()) or 1
    for n, x in acc.items():
        if n not in vg:
            vg[n] = ob.vertex_groups.new(name=n)
        vg[n].add([v.index], x / tot, "REPLACE")
ob.parent = hair_arm
mod = ob.modifiers.new("Armature", "ARMATURE")
mod.object = hair_arm

bpy.data.objects.remove(body, do_unlink=True)
for o in list(bpy.data.objects):
    if o.type == "ARMATURE" and o is not hair_arm:
        bpy.data.objects.remove(o, do_unlink=True)
hair_arm.name = "Armature"
print("BACKHAIR verts", len(shell.vertices), "faces", len(shell.polygons))
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", use_selection=True, export_skins=True,
                          export_animations=False, export_morph=False)
print("WROTE", OUT)
