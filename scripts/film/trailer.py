# Trailerul de pe pagina de prezentare (~37 s): bucatile cele mai bune din filmul de la inceput, fara text
# (textul il pune pagina deasupra, ca sa se poata traduce si schimba fara alt render).
#
#   blender -b --factory-startup --python scripts/film/trailer.py -- <cadre> public/film/trailer.mp4
import os
import sys

import bpy

argv = sys.argv[sys.argv.index("--") + 1 :]
frames_dir, out = argv[0], os.path.abspath(argv[1])

# (cadru, de la ce imagine, cate imagini) la 24 pe secunda
CUTS = [
    ("shot01", 30, 72),  # holul, cearsaful
    ("shot02", 40, 72),  # el merge
    ("shot04", 60, 96),  # felinarul gasit
    ("shot06", 30, 120),  # copiii intra
    ("shot07", 20, 96),  # el numara
    ("shot10", 40, 60),  # scoala
    ("shot11", 40, 60),  # padurea
    ("shot12", 50, 60),  # restaurantul
    ("shot13", 30, 72),  # acasa
    ("shot14", 40, 72),  # numara la tine acasa
    ("shot15", 60, 96),  # finalul
]

scene = bpy.context.scene
scene.render.fps = 24
scene.render.resolution_x = 1280
scene.render.resolution_y = 536
scene.render.resolution_percentage = 100
ed = scene.sequence_editor_create()
strips = ed.strips if hasattr(ed, "strips") else ed.sequences

at = 1
for shot, start, count in CUTS:
    folder = os.path.join(frames_dir, shot)
    files = sorted(f for f in os.listdir(folder) if f.endswith(".png"))[start : start + count]
    if not files:
        continue
    s = strips.new_image(f"{shot}-{start}", os.path.join(folder, files[0]), 1, at)
    for f in files[1:]:
        s.elements.append(f)
    print(shot, at, len(files))
    at += len(files)
scene.frame_start = 1
scene.frame_end = at - 1

r = scene.render
im = r.image_settings
if hasattr(im, "media_type"):
    im.media_type = "VIDEO"
im.file_format = "FFMPEG"
r.ffmpeg.format = "MPEG4"
r.ffmpeg.codec = "H264"
r.ffmpeg.constant_rate_factor = "MEDIUM"
r.ffmpeg.ffmpeg_preset = "BEST"
r.ffmpeg.gopsize = 48
r.ffmpeg.audio_codec = "NONE"
os.makedirs(os.path.dirname(out), exist_ok=True)
r.filepath = out
r.use_file_extension = False
bpy.ops.render.render(animation=True)
print("GATA", out, at - 1, "cadre")
