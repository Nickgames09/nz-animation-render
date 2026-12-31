"""Converter o bruto SDR do Toon-POV de canvas sRGB para vídeo BT.709.
O pin do motor usa JPEG/PNG de canvas sRGB; seu H.264 intermediário identifica
matriz 470bg/TV ou PC (JPEG/full), sem primárias ou curva. Não aplicar a material arbitrário.
"""
import argparse
import json
import subprocess
from pathlib import Path

FILTER = ('zscale=matrixin=470bg:primariesin=709:transferin=iec61966-2-1:rangein=limited:'
          'matrix=709:primaries=709:transfer=709:range=limited,format=yuv420p,setsar=1')

def probe(path):
    streams=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0',
        '-show_streams','-of','json',str(path)]))['streams']
    if len(streams)!=1: raise ValueError('Fonte de vídeo ausente')
    return streams[0]

def convert(source, dest):
    v=probe(source)
    if v.get('color_space')!='bt470bg' or v.get('color_range') not in ('tv','pc') or any(
            v.get(k) not in (None,'unknown','unspecified') for k in ('color_primaries','color_transfer')):
        raise ValueError('Bruto fora da origem SDR canvas esperada; não adivinhar metadados')
    subprocess.run(['ffmpeg','-v','error','-nostdin','-xerror','-n','-i',str(source),'-map','0:v:0',
        '-an','-vf',FILTER.replace('rangein=limited','rangein=full') if v['color_range']=='pc' else FILTER,'-c:v','libx264','-preset','fast','-threads','4','-crf','16','-g','60',
        '-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
        '-movflags','+faststart',str(dest)],check=True)
    a=probe(dest)
    if any(a.get(k)!=v.get(k) for k in ('width','height','nb_frames','avg_frame_rate')) or any(
            a.get(k)!='bt709' for k in ('color_space','color_primaries','color_transfer')):
        raise ValueError('Saída não preserva quadros ou não está em BT.709')

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('source',type=Path);p.add_argument('dest',type=Path)
    a=p.parse_args();convert(a.source,a.dest)
