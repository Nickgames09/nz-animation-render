"""Adapta cortes horizontais zumbi p/ vertical: cena 1080x608 centralizada
(y=656..1264, centro 960), fundo desfocado vivo da própria cena e título
integrado sobre o fundo superior, sem empurrar a cena (Nicolas, 2026-12-19).
"""
from PIL import Image, ImageDraw, ImageFont
import subprocess, os, sys

BASE = '/home/hatch/workspace/goals/3-anima-es-por-dia-na-nz-anims/files/2026-12-19/'
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
JOBS = [
    ('2026-12-19-zumbi-dia1-corte1-hook-v2.mp4',
     '2026-12-19-zumbi-dia1-corte1-hook-v4-centralizado.mp4',
     [('DIA 1 NO APOCALIPSE ZUMBI', 58, (255, 255, 255), 300),
      ('comida pra 2 dias... e agora?', 52, (255, 225, 0), 390)]),
    ('2026-12-19-zumbi-dia1-corte2-decisao-v3.mp4',
     '2026-12-19-zumbi-dia1-corte2-decisao-v4-centralizado.mp4',
     [('ENTRA x VOLTA?', 72, (255, 225, 0), 310),
      ('você decide o Dia 2', 52, (255, 255, 255), 405)]),
]

only = sys.argv[1] if len(sys.argv) > 1 else ''
for src, out, lines in JOBS:
    if only and only not in out:
        continue
    ov = f'/tmp/{out}.png'
    im = Image.new('RGBA', (1080, 1920), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for txt, size, color, y in lines:
        f = ImageFont.truetype(FONT, size)
        box = d.textbbox((0, 0), txt, font=f, stroke_width=3)
        x = (1080 - (box[2] - box[0])) // 2 - box[0]
        d.text((x, y), txt, font=f, fill=color + (255,),
               stroke_width=3, stroke_fill=(0, 0, 0, 220))
    im.save(ov)
    fc = ("[0:v]crop=1080:608:0:980,split=2[scene][bgin];"
          "[bgin]scale=270:152,boxblur=12:2,scale=3414:1920:flags=bicubic,"
          "crop=1080:1920:x='1167+260*sin(t/1.9)':y=0,"
          "eq=brightness=-0.08:saturation=0.95[bg];"
          "[bg][scene]overlay=0:656[base];[base][1:v]overlay=0:0,format=yuv420p[v]")
    subprocess.run(
        ['ffmpeg', '-y', '-v', 'error', '-i', BASE + src, '-loop', '1', '-i', ov,
         '-filter_complex', fc, '-map', '[v]', '-map', '0:a?', '-r', '60',
         '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'medium',
         '-crf', '17', '-maxrate', '16M', '-bufsize', '32M', '-g', '60',
         '-c:a', 'copy', '-shortest', '-movflags', '+faststart', BASE + out],
        check=True)
    print(out, os.path.getsize(BASE + out))
