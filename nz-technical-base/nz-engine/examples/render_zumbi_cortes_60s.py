"""Cortes zumbi 60s centralizados (Nicolas 2026-12-19: cada corte 1 minuto).
Direto do piloto horizontal v4 (não dos verticais baixos): cena 1080x608
em y=656..1264 (centro 960), fundo desfocado vivo, título no topo e painel
de votação/inventário embaixo preenchendo o canvas. Corte1 = piloto inteiro
+ freeze CTA até 60,0s. Corte2 = cold open da decisão + "como cheguei aqui"
+ freeze CTA, 60,0s. Episódio longo futuro (>=5min): cortes de 60s de
trechos distintos, nunca repetir o episódio inteiro."""
from PIL import Image, ImageDraw, ImageFont
import subprocess, os

SRC = '/home/hatch/workspace/your_files/nz-apocalipse-zumbi-piloto-dia1-v4.mp4'
BASE = '/home/hatch/workspace/goals/3-anima-es-por-dia-na-nz-anims/files/2026-12-19/'
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
DUR = 58.917

def overlay(path, title, sub, label=None):
    im = Image.new('RGBA', (1080, 1920), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # painéis topo/base semitransparentes p/ legibilidade
    d.rectangle([0, 0, 1080, 640], fill=(5, 8, 18, 110))
    d.rectangle([0, 1280, 1080, 1920], fill=(5, 8, 18, 150))
    def center(txt, size, color, y):
        f = ImageFont.truetype(FONT, size)
        b = d.textbbox((0, 0), txt, font=f, stroke_width=3)
        d.text(((1080 - (b[2]-b[0]))//2 - b[0], y), txt, font=f,
               fill=color + (255,), stroke_width=3, stroke_fill=(0, 0, 0, 230))
    center(title, 64, (255, 255, 255), 330)
    center(sub, 54, (255, 225, 0), 425)
    if label:
        center(label, 44, (140, 220, 255), 540)
    center('ENTRA x VOLTA?', 72, (255, 225, 0), 1400)
    center('comenta 1 palavra: você decide o Dia 2', 42, (255, 255, 255), 1510)
    center('comida 2 dias · água 1 garrafa · bateria 12%', 40, (200, 215, 235), 1620)
    center('episódio completo no YouTube @nzanims', 40, (200, 215, 235), 1700)
    im.save(path)

def render(out, segments, ovs, pan=False):
    """segments: [(start,end)]; ovs: [(png, enable_expr_or_None)]"""
    inputs, fc, labels = [], [], []
    for i, (a, b) in enumerate(segments):
        inputs += ['-ss', str(a), '-t', str(b - a), '-i', SRC]
        vf = ("scale=1134:638,crop=1080:608:x='27+18*sin(t/2.3)':y=15,setsar=1,fps=60"
              if pan else "scale=1080:608,setsar=1,fps=60")
        fc.append(f"[{i}:v]{vf}[v{i}];"
                  f"[{i}:a]aresample=48000[a{i}]")
        labels.append(f"[v{i}][a{i}]")
    n = len(segments)
    fc.append(''.join(labels) + f"concat=n={n}:v=1:a=1[scene][aud]")
    # freeze final p/ fechar 60,0s
    total = sum(b - a for a, b in segments)
    freeze = max(0.0, 60.0 - total)
    fc.append(f"[scene]tpad=stop_mode=clone:stop_duration={freeze:.3f},"
              "pad=1080:1920:0:656:color=0x080b1a[base0]")
    cur = 'base0'
    for j, (png, enable) in enumerate(ovs):
        inputs += ['-loop', '1', '-t', '60', '-i', png]
        en = f":enable='{enable}'" if enable else ''
        fc.append(f"[{cur}][{n+j}:v]overlay=0:0{en}[base{j+1}]")
        cur = f'base{j+1}'
    fc.append(f"[{cur}]format=yuv420p[vout]")
    fc.append(f"[aud]apad,atrim=0:60,afade=t=out:st=59.4:d=0.6[aout]")
    subprocess.run(['ffmpeg', '-y', '-v', 'error'] + inputs +
                   ['-filter_complex', ';'.join(fc), '-map', '[vout]',
                    '-map', '[aout]', '-t', '60', '-r', '60',
                    '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'veryfast', '-tune', 'animation',
                    '-crf', '20', '-maxrate', '8M', '-bufsize', '16M', '-g', '60',
                    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
                    '-movflags', '+faststart', BASE + out], check=True)
    print(out, os.path.getsize(BASE + out))

overlay('/tmp/zumbi-ov1.png', 'DIA 1 NO APOCALIPSE ZUMBI', 'comida pra 2 dias... e agora?')
overlay('/tmp/zumbi-ov2a.png', 'ENTRA x VOLTA?', 'ela só virou a cabeça pra mim')
overlay('/tmp/zumbi-ov2b.png', 'ENTRA x VOLTA?', 'como eu cheguei aqui...')

import sys
if len(sys.argv) < 2 or sys.argv[1] == '1':
    render('2026-12-19-zumbi-dia1-corte1-60s-v5.mp4',
           [(0, DUR)], [('/tmp/zumbi-ov1.png', None)], pan=True)
# decisão = trecho final do piloto; depois o começo (como cheguei aqui)
if len(sys.argv) < 2 or sys.argv[1] == '2':
  render('2026-12-19-zumbi-dia1-corte2-60s-v5.mp4',
         [(DUR - 19.0, DUR), (0, DUR - 19.0)],
         [('/tmp/zumbi-ov2a.png', 'lt(t,19)'),
          ('/tmp/zumbi-ov2b.png', 'gte(t,19)')])
