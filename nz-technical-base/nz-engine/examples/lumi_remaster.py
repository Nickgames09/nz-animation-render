#!/usr/bin/env python3
"""Render the Lumi v7+ remaster prototype (approval only, never auto-post).

Chunked (4 segments, fresh process each) to keep peak memory low alongside
parallel engine work; then concat + loudnorm -14 LUFS mux, cover + sheet.
Usage: python3 examples/lumi_remaster.py [voice_dir] [out_mp4]
Internal: --chunk START END SEG.mp4
"""
import os, subprocess, sys
ROOT = os.path.join(os.path.dirname(__file__), "..")
sys.path.insert(0, ROOT)

if len(sys.argv) > 1 and sys.argv[1] == "--chunk":
    from nzengine.lumi import EpisodeSpec, render_episode
    voice = os.path.expanduser("~/workspace/nz-engine/build/lumi")
    qa = render_episode(EpisodeSpec(voice_dir=voice, out_mp4=sys.argv[4],
                        start_frame=int(sys.argv[2]), end_frame=int(sys.argv[3]),
                        segment=True))
    print("CHUNK QA:", qa); sys.exit(0)

voice = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser("~/workspace/nz-engine/build/lumi")
out = sys.argv[2] if len(sys.argv) > 2 else os.path.expanduser(
    "~/workspace/your_files/nz-engine-lumi-remaster-prototipo.mp4")
base = out.rsplit(".", 1)[0]
segs = []
for k in range(4):
    seg = os.path.join(voice, f"seg{k}.mp4"); segs.append(seg)
    subprocess.run([sys.executable, __file__, "--chunk", str(k * 228),
                    str((k + 1) * 228), seg], check=True)
lst = os.path.join(voice, "segs.txt")
open(lst, "w").write("".join(f"file '{s}'\n" for s in segs))
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0",
                "-i", lst, "-i", os.path.join(voice, "mix.wav"),
                "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                "-af", "loudnorm=I=-14:TP=-1:LRA=11", "-shortest", out], check=True)
# cover + contact sheet from final frames
from PIL import Image, ImageDraw, ImageFont
stills = []
for mark in (1.2, 5.8, 10.8, 13.8):
    p = os.path.join(voice, f"still-{mark}.png")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", str(mark), "-i", out,
                    "-frames:v", "1", p], check=True)
    stills.append(Image.open(p))
cover = stills[2].copy(); cd = ImageDraw.Draw(cover)
f1 = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 118)
f2 = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 54)
cd.text((540, 210), "LUMI", font=f1, fill=(255, 255, 255), anchor="mm",
        stroke_width=5, stroke_fill=(10, 12, 40))
cd.text((540, 320), "remaster v7+", font=f2, fill=(255, 214, 64), anchor="mm",
        stroke_width=3, stroke_fill=(10, 12, 40))
cover.save(base + "-capa.png")
sheet = Image.new("RGB", (1080, 960), (12, 14, 34))
for idx, st in enumerate(stills):
    thumb = st.resize((270, 480)); sheet.paste(thumb, (idx * 270, 0))
    sheet.paste(st.crop((360, 700, 900, 1240)).resize((270, 480)), (idx * 270, 480))
sheet.save(base + "-contact-sheet.png")
print("OUT:", out)
