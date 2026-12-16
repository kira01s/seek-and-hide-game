# Randeaza in Blender un cadru din filmul de la inceput, scos din joc de /unelte-film (GLB + JSON).
#
#   blender -b --factory-startup --python scripts/film/render.py -- <export>/shot08.glb <iesire> [--still N] [--scale 100]
#
# Fara --still: toate cadrele, ca PNG, in <iesire>/shot08/0001.png ...  Cu --still N: doar cadrul N, in <iesire>/shot08-still.png
import json
import math
import os
import sys

import bpy
from mathutils import Matrix

argv = sys.argv[sys.argv.index("--") + 1 :]
glb, out = argv[0], argv[1]
still = int(argv[argv.index("--still") + 1]) if "--still" in argv else None
# --range A B: doar cadrele A..B (pentru teste de viteza)
span = (int(argv[argv.index("--range") + 1]), int(argv[argv.index("--range") + 2])) if "--range" in argv else None
scale = int(argv[argv.index("--scale") + 1]) if "--scale" in argv else 100
name = os.path.splitext(os.path.basename(glb))[0]
meta = json.load(open(glb[:-4] + ".json", encoding="utf-8"))
HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(HERE, "..", "..", "public", "fonts", "Caveat.ttf")

# cat de tare ard luminile fata de joc: jocul le stinge mai incet cu distanta decat lumina adevarata
LIGHT_GAIN = 1.6
# lumina ambientala a jocului, ca lumina a cerului in Blender (in joc: intensitate / pi): umbrele raman intunecate,
# dar se vede ce e in ele (la 0.2 erau negre de tot)
AMBIENT_GAIN = float(os.environ.get("FILM_AMBIENT", "0.45"))
# cat de luminos e tot cadrul (in trepte de diafragma; 1 = de doua ori mai luminos)
EXPOSURE = float(os.environ.get("FILM_EXPOSURE", "0.5"))
# ceata in aer (volum); oprita: in EEVEE intuneca tot cadrul chiar si foarte subtire. Ceata hartii ramane (vezi compozitia)
HAZE = float(os.environ.get("FILM_HAZE", "0"))
# contrastul (AgX): cat de adanci sunt umbrele
LOOK = os.environ.get("FILM_LOOK", "AgX - Medium High Contrast")
# lumina de umplere care merge cu camera (ca la filmare): se vad fetele si ce e aproape, fara sa se piarda intunericul din fund
FILL = float(os.environ.get("FILM_FILL", "8"))
# jocul e gandit pe 16:10; la formatul lat, acelasi camp orizontal inseamna un unghi vertical mai mic
FOV_WIDE = 0.72


def color(hex_):
    h = hex_.lstrip("#")
    srgb = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    # culorile din joc sunt sRGB; Blender lucreaza liniar
    return [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]


scene = bpy.context.scene
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
scene.render.fps = meta["fps"]
scene.frame_start = 1
# cadrele 1..dur*24 (exportul are unul in plus, la capat): lipite, cadrele dau exact durata filmului
scene.frame_end = meta["frames"] - 1

# luminile ca in Blender, nu fizic: altfel ies de ~700 de ori mai slabe decat in joc
bpy.ops.import_scene.gltf(filepath=glb, export_import_convert_lighting_mode="COMPAT")

# ---- camera: cea din joc, cu miscarea ei; claritatea pe punctul urmarit de film ----
cam = next(o for o in scene.objects if o.type == "CAMERA")
focus = next((o for o in scene.objects if o.name.startswith("FilmFocus")), None)
scene.camera = cam
# umplerea: o lumina mare si moale, putin deasupra camerei, fara umbre (lumina ambientala nu intra in camere: o opresc peretii)
# un cadru isi poate cere umplerea lui (afara, la pereti albi de aproape, 8 ar arde totul in alb)
if meta.get("fill") is not None:
    FILL = float(meta["fill"])
if FILL > 0:
    fill = bpy.data.objects.new("FilmFill", bpy.data.lights.new("FilmFill", "POINT"))
    fill.data.energy = FILL
    fill.data.shadow_soft_size = 1.2
    fill.data.color = (1.0, 0.93, 0.85)
    fill.data.use_shadow = False
    if hasattr(fill.data, "volume_factor"):
        fill.data.volume_factor = 0.0
    scene.collection.objects.link(fill)
    fill.parent = cam
    # mai departe in spatele camerei: ce e chiar in fata obiectivului nu se arde
    fill.location = (0.4, 0.5, 0.7)
cam.data.sensor_fit = "VERTICAL"
cam.data.angle_y = math.radians(meta["fov"] * FOV_WIDE)
cam.data.clip_start = 0.05
cam.data.clip_end = 100
if focus and not meta["big"]:
    cam.data.dof.use_dof = True
    cam.data.dof.focus_object = focus
    cam.data.dof.aperture_fstop = 2.2
    cam.data.dof.aperture_blades = 7

# ---- luminile: puterea, cat bat (ca in joc), umbre moi; felinarul si focul palpaie ----
by_name = {l["name"]: l for l in meta["lights"]}
for o in scene.objects:
    if o.type != "LIGHT":
        continue
    o.data.energy *= LIGHT_GAIN
    info = by_name.get(o.name.split(".")[0])
    if info and info["distance"] > 0 and hasattr(o.data, "use_custom_distance"):
        o.data.use_custom_distance = True
        o.data.cutoff_distance = info["distance"]
    if o.data.type == "SUN":
        # luna: putin mai tare, ca sa contureze copacii si oamenii
        o.data.energy *= 2
        o.data.angle = 0.02
    if o.data.type in ("POINT", "SPOT"):
        o.data.shadow_soft_size = 0.06
    if info and info["color"] in ("#ffb347", "#ff9a4d"):
        base = o.data.energy
        d = o.data.driver_add("energy").driver
        d.expression = f"{base:.4f} * (0.86 + 0.1 * noise.noise((frame * 0.35, {hash(o.name) % 97}, 0)) + 0.05 * noise.noise((frame * 1.3, 0, {hash(o.name) % 31})))"

# ---- ce straluceste singur (flacari, becuri, ecrane): fara umbra, si mai luminos, ca sa prinda stralucire ----
for o in scene.objects:
    if o.type == "MESH" and o.name.startswith("glow"):
        o.visible_shadow = False
        for slot in o.material_slots:
            m = slot.material
            if not m or not m.node_tree or m.get("glow"):
                continue
            m["glow"] = True
            for n in m.node_tree.nodes:
                if n.type in ("BACKGROUND", "EMISSION") and "Strength" in n.inputs:
                    n.inputs["Strength"].default_value = 3.0

# ---- flacarile focului: nu conuri pline, ci foc care paleste in sus si se zbate (zgomot animat) ----
def flame_material(base):
    m = bpy.data.materials.new("flacara")
    if hasattr(m, "surface_render_method"):
        m.surface_render_method = "BLENDED"
    nt = m.node_tree
    nt.nodes.clear()
    tc = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.noise_dimensions = "4D"
    noise.inputs["Scale"].default_value = 3.5
    noise.inputs["Detail"].default_value = 4
    d = noise.inputs["W"].driver_add("default_value").driver
    d.expression = "frame / 9"
    nt.links.new(tc.outputs["Generated"], noise.inputs["Vector"])
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    # cat de sus in flacara: jos plina, sus se stinge
    fade = nt.nodes.new("ShaderNodeMapRange")
    fade.inputs["From Min"].default_value = 0.15
    fade.inputs["From Max"].default_value = 1.0
    fade.inputs["To Min"].default_value = 1.0
    fade.inputs["To Max"].default_value = 0.0
    nt.links.new(sep.outputs["Z"], fade.inputs["Value"])
    mul = nt.nodes.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    nt.links.new(fade.outputs[0], mul.inputs[0])
    edge = nt.nodes.new("ShaderNodeMapRange")
    edge.inputs["From Min"].default_value = 0.35
    edge.inputs["From Max"].default_value = 0.65
    nt.links.new(noise.outputs["Fac"], edge.inputs["Value"])
    nt.links.new(edge.outputs[0], mul.inputs[1])
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = base
    em.inputs["Strength"].default_value = 6.0
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(mul.outputs[0], mix.inputs[0])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(em.outputs[0], mix.inputs[2])
    outn = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(mix.outputs[0], outn.inputs[0])
    return m


for o in scene.objects:
    if o.type == "MESH" and "flame" in o.name and o.material_slots and o.material_slots[0].material:
        old = o.material_slots[0].material
        em = next((n for n in old.node_tree.nodes if n.type == "EMISSION"), None)
        base = tuple(em.inputs["Color"].default_value) if em else (1, 0.4, 0.05, 1)
        o.material_slots[0].material = flame_material(base)

# oglinzile: sticla neteda ca metalul reflecta lumea si iese un arc alb, ca o lampa;
# o fac putin mata si mai inchisa, ca o oglinda veche, patata (obiectele n-au nume in export: dupa material)
for mat in bpy.data.materials:
    if "mirror" not in mat.name.lower() or not mat.use_nodes:
        continue
    nt_m = mat.node_tree
    for n in list(nt_m.nodes):
        if n.type != "BSDF_PRINCIPLED":
            continue
        for socket, value in (("Roughness", 0.45), ("Metallic", 0.5)):
            for link in list(n.inputs[socket].links):
                nt_m.links.remove(link)
            n.inputs[socket].default_value = value
        base = n.inputs["Base Color"]
        if base.links:
            src = base.links[0].from_socket
            # un nod simplu de luminozitate (cu nodul Mix, EEVEE cadea dupa cateva cadre)
            dim = nt_m.nodes.new("ShaderNodeHueSaturation")
            dim.inputs["Value"].default_value = 0.35
            nt_m.links.new(src, dim.inputs["Color"])
            nt_m.links.new(dim.outputs["Color"], base)

# ---- lumea: fundalul hartii pentru camera, lumina ambientala pentru rest ----
world = bpy.data.worlds.new("film") if not scene.world else scene.world
scene.world = world
world.use_nodes = True
nt = world.node_tree
nt.nodes.clear()
bg_cam = nt.nodes.new("ShaderNodeBackground")
bg_cam.inputs["Color"].default_value = (*color(meta["background"]), 1)
bg_amb = nt.nodes.new("ShaderNodeBackground")
amb = meta["ambient"] or {"color": "#ffffff", "intensity": 0}
bg_amb.inputs["Color"].default_value = (*color(amb["color"]), 1)
bg_amb.inputs["Strength"].default_value = amb["intensity"] * AMBIENT_GAIN
path = nt.nodes.new("ShaderNodeLightPath")
mix = nt.nodes.new("ShaderNodeMixShader")
wout = nt.nodes.new("ShaderNodeOutputWorld")
nt.links.new(path.outputs["Is Camera Ray"], mix.inputs[0])
nt.links.new(bg_amb.outputs[0], mix.inputs[1])
nt.links.new(bg_cam.outputs[0], mix.inputs[2])
nt.links.new(mix.outputs[0], wout.inputs[0])
# aerul: praf si ceata subtire, ca razele luminilor sa se vada (ca intr-o casa veche, ca intr-o padure noaptea)
if HAZE > 0:
    # doar imprastie lumina (nu o inghite: altfel tot cadrul se intuneca)
    vol = nt.nodes.new("ShaderNodeVolumeScatter")
    vol.inputs["Density"].default_value = HAZE
    vol.inputs["Anisotropy"].default_value = 0.5
    vol.inputs["Color"].default_value = (0.85, 0.87, 0.95, 1)
    nt.links.new(vol.outputs[0], wout.inputs["Volume"])

# ceata liniara a jocului: trecerea de ceata (mist) amestecata cu culoarea ei in compozitie
if meta["fog"]:
    world.mist_settings.start = meta["fog"]["near"]
    world.mist_settings.depth = meta["fog"]["far"] - meta["fog"]["near"]
    world.mist_settings.falloff = "LINEAR"
    bpy.context.view_layer.use_pass_mist = True

# ---- scrisul de pe pereti: text adevarat, cu acelasi scris de mana ----
font = bpy.data.fonts.load(FONT) if os.path.exists(FONT) else None
# jocul are Y in sus; Blender are Z in sus (ca la importul GLB)
Y_UP = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
for i, s in enumerate(meta["signs"]):
    cu = bpy.data.curves.new(f"sign{i}", "FONT")
    cu.body = s["text"]
    if font:
        cu.font = font
    cu.size = s["size"]
    cu.space_line = s["lineHeight"]
    cu.align_x = "CENTER"
    cu.align_y = "CENTER"
    mat = bpy.data.materials.new(f"sign{i}")
    mat.use_nodes = True
    p = mat.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = (*color(s["color"]), 1)
    p.inputs["Roughness"].default_value = 0.9
    cu.materials.append(mat)
    ob = bpy.data.objects.new(f"sign{i}", cu)
    m = s["matrix"]
    mt = Matrix([[m[0], m[4], m[8], m[12]], [m[1], m[5], m[9], m[13]], [m[2], m[6], m[10], m[14]], [0, 0, 0, 1]])
    # putin in fata peretelui, ca sa nu se bata cu el
    ob.matrix_world = Y_UP @ mt @ Matrix.Translation((0, 0, 0.004))
    scene.collection.objects.link(ob)

# ---- randarea: EEVEE, format lat de cinema, neclaritate de miscare ----
r = scene.render
engines = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items]
r.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in engines else "BLENDER_EEVEE"
r.resolution_x = 1280
r.resolution_y = 536
r.resolution_percentage = scale
r.use_motion_blur = os.environ.get("FILM_BLUR", "1") == "1"
r.motion_blur_shutter = 0.5
ee = scene.eevee
ee.taa_render_samples = int(os.environ.get("FILM_SAMPLES", "16"))
for attr, val in (("use_shadows", True), ("shadow_ray_count", 2), ("shadow_step_count", 8), ("use_gtao", True), ("gtao_distance", 0.6), ("volumetric_tile_size", "8"), ("volumetric_samples", 48), ("volumetric_shadow_samples", 16), ("use_volumetric_shadows", True)):
    if hasattr(ee, attr):
        setattr(ee, attr, val)
scene.view_settings.view_transform = "AgX"
for look in (LOOK, "AgX - Base Contrast", "None"):
    try:
        scene.view_settings.look = look
        break
    except TypeError:
        pass
scene.view_settings.exposure = EXPOSURE

# ---- compozitia: ceata, stralucire in jurul luminilor, culori de film, vigneta ----
def compositor():
    if hasattr(scene, "compositing_node_group"):
        tree = bpy.data.node_groups.new("film", "CompositorNodeTree")
        scene.compositing_node_group = tree
        tree.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
        out_node = tree.nodes.new("NodeGroupOutput")
        out_socket = out_node.inputs[0]
    else:
        scene.use_nodes = True
        tree = scene.node_tree
        tree.nodes.clear()
        out_node = tree.nodes.new("CompositorNodeComposite")
        out_socket = out_node.inputs["Image"]
    N, L = tree.nodes, tree.links
    rl = N.new("CompositorNodeRLayers")
    img = rl.outputs["Image"]
    if meta["fog"] and "Mist" in rl.outputs:
        fog = N.new("CompositorNodeMixRGB") if hasattr(bpy.types, "CompositorNodeMixRGB") else N.new("ShaderNodeMix")
        if fog.bl_idname == "ShaderNodeMix":
            fog.data_type = "RGBA"
            L.new(rl.outputs["Mist"], fog.inputs["Factor"])
            L.new(img, fog.inputs["A"])
            fog.inputs["B"].default_value = (*color(meta["fog"]["color"]), 1)
            img = fog.outputs["Result"]
        else:
            L.new(rl.outputs["Mist"], fog.inputs[0])
            L.new(img, fog.inputs[1])
            fog.inputs[2].default_value = (*color(meta["fog"]["color"]), 1)
            img = fog.outputs[0]
    glare = N.new("CompositorNodeGlare")
    for attr, val in (("glare_type", "BLOOM"), ("quality", "HIGH"), ("threshold", 0.8), ("size", 7), ("mix", -0.75)):
        try:
            setattr(glare, attr, val)
        except (AttributeError, TypeError):
            pass
    for key, val in (("Type", "Bloom"), ("Threshold", 0.8), ("Strength", 0.35), ("Size", 0.6)):
        if key in glare.inputs:
            try:
                glare.inputs[key].default_value = val
            except TypeError:
                pass
    L.new(img, glare.inputs["Image"])
    img = glare.outputs["Image"] if "Image" in glare.outputs else glare.outputs[0]
    # umbre spre albastru-verde, lumini spre portocaliu
    cb = N.new("CompositorNodeColorBalance")
    # (gamma putin peste 1: tonurile de mijloc se deschid, negrul ramane negru)
    lift, gamma, gain = (0.98, 1.0, 1.03), (1.08, 1.08, 1.1), (1.05, 1.0, 0.93)
    for attr, val in (("lift", lift), ("gamma", gamma), ("gain", gain)):
        try:
            setattr(cb, attr, val)
        except (AttributeError, TypeError):
            pass
    for key, val in (("Lift", lift), ("Gamma", gamma), ("Gain", gain)):
        if key in cb.inputs:
            try:
                cb.inputs[key].default_value = (*val, 1)
            except (TypeError, ValueError):
                pass
    L.new(img, cb.inputs["Image"])
    img = cb.outputs[0]
    # vigneta: marginile se intuneca usor
    mask = N.new("CompositorNodeEllipseMask")
    for key, val in (("Width", 1.15), ("Height", 1.25)):
        if key in mask.inputs:
            mask.inputs[key].default_value = val
    for attr, val in (("width", 1.15), ("height", 1.25)):
        if hasattr(mask, attr):
            setattr(mask, attr, val)
    soft = N.new("CompositorNodeBlur")
    for attr, val in (("size_x", 300), ("size_y", 300), ("filter_type", "GAUSS")):
        try:
            setattr(soft, attr, val)
        except (AttributeError, TypeError):
            pass
    if "Size" in soft.inputs:
        try:
            soft.inputs["Size"].default_value = (300, 300)
        except (TypeError, ValueError):
            soft.inputs["Size"].default_value = 300
    L.new(mask.outputs[0], soft.inputs[0])
    vig = N.new("ShaderNodeMix") if not hasattr(bpy.types, "CompositorNodeMixRGB") else N.new("CompositorNodeMixRGB")
    if vig.bl_idname == "ShaderNodeMix":
        vig.data_type = "RGBA"
        vig.blend_type = "MULTIPLY"
        # inmultit doar pe jumatate: colturile raman la ~55%, nu negre
        vig.inputs["Factor"].default_value = 0.45
        L.new(img, vig.inputs["A"])
        L.new(soft.outputs[0], vig.inputs["B"])
        img = vig.outputs["Result"]
    else:
        vig.blend_type = "MULTIPLY"
        vig.inputs[0].default_value = 0.45
        L.new(img, vig.inputs[1])
        L.new(soft.outputs[0], vig.inputs[2])
        img = vig.outputs[0]
    L.new(img, out_socket)
    for n in N:
        print("NODE", n.bl_idname, [s.name for s in n.inputs if s.is_linked])


compositor()

# se poate relua: cadrele deja facute se sar
r.use_overwrite = False
r.use_placeholder = True
r.image_settings.file_format = "PNG"
r.image_settings.color_depth = "8"
os.makedirs(out, exist_ok=True)
if still is not None:
    scene.frame_set(still)
    r.filepath = os.path.join(out, f"{name}-still.png")
    bpy.ops.render.render(write_still=True)
else:
    r.filepath = os.path.join(out, name, "")
    if span:
        scene.frame_start, scene.frame_end = span
    bpy.ops.render.render(animation=True)
print("GATA", name)
if os.environ.get("FILM_DEBUG"):
    exec(open(os.environ["FILM_DEBUG"]).read())
