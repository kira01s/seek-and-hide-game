# Lipeste cadrele randate (render.py) intr-un singur video, in ordinea cadrelor filmului.
#
#   blender -b --factory-startup --python scripts/film/encode.py -- <cadre> public/film/intro.mp4
#
# <cadre> are cate un folder pe cadru: shot00/0001.png, shot01/0001.png ...
import os
import sys

import bpy

argv = sys.argv[sys.argv.index("--") + 1 :]
frames_dir, out = argv[0], os.path.abspath(argv[1])

scene = bpy.context.scene
scene.render.fps = 24
scene.render.resolution_x = 1280
scene.render.resolution_y = 536
scene.render.resolution_percentage = 100
ed = scene.sequence_editor_create()
# Blender 5: "strips" (o colectie goala e tot o colectie, nu trecem la "sequences")
strips = ed.strips if hasattr(ed, "strips") else ed.sequences

at = 1
for shot in sorted(d for d in os.listdir(frames_dir) if d.startswith("shot")):
    folder = os.path.join(frames_dir, shot)
    files = sorted(f for f in os.listdir(folder) if f.endswith(".png"))
    if not files:
        continue
    s = strips.new_image(shot, os.path.join(folder, files[0]), 1, at)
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
r.ffmpeg.constant_rate_factor = "HIGH"
r.ffmpeg.ffmpeg_preset = "BEST"
# un cadru cheie pe secunda: sariturile la cadrul urmator (Enter, bara de timp) sunt instant
r.ffmpeg.gopsize = 24
r.ffmpeg.audio_codec = "NONE"
os.makedirs(os.path.dirname(out), exist_ok=True)
r.filepath = out
r.use_file_extension = False
bpy.ops.render.render(animation=True)
print("GATA", out, at - 1, "cadre")
