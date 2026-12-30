"""Folhas ampliadas por plano. As coordenadas referem-se ao master e não ao proxy."""
import argparse
from fractions import Fraction
import json
from pathlib import Path
import subprocess
import sys

from nz_prova import cuts, ffinfo, hash_file
from nz_originalidade import ler


def campos(plan, areas, width, height):
    shots=list(cuts(plan))
    if not shots or len({s['id'] for s in shots})!=len(shots):
        raise ValueError('Planos ausentes ou duplicados')
    if set(areas)!={s['id'] for s in shots}:
        raise ValueError('Defina uma área para cada plano, sem sobras')
    for shot in shots:
        reason,box=areas[shot['id']]
        if not isinstance(reason,str) or not reason.strip():
            raise ValueError('Explique o que conferir')
        x,y,w,h=box
        if (any(type(v)!=int or v%2 or v<0 for v in box) or min(w,h)<64
            or x+w>width or y+h>height):
            raise ValueError(shot['id']+' área inválida (x,y,largura,altura em pixels pares)')
        # 30 fps. O intervalo máximo de sete quadros garante pelo menos quatro amostras/s.
        lo,hi=shot['primeiro'],shot['ultimo']
        frames=sorted(set(range(lo,hi+1,7))|{shot['meio'],hi})
        yield dict(shot,conferir=reason,area=box,quadros=frames)


def gerar(plan,areas,video,out):
    info=ffinfo(video)
    if any(Fraction(info[k])!=30 for k in ('avg_frame_rate','r_frame_rate')):
        raise ValueError('Exige 30 fps')
    items=list(campos(plan,areas,info['width'],info['height']))
    if int(info['nb_frames'])!=items[-1]['ultimo']+1:
        raise ValueError('A montagem não bate com o roteiro')
    out.mkdir(parents=True,exist_ok=False)
    # Uma decodificação por lote. Separar lotes de planos para limitar o uso de memória em peças longas.
    for base in range(0,len(items),8):
        group=items[base:base+8]
        graph=['[0:v]split='+str(len(group))+''.join('[i%d]'%i for i in range(len(group)))]
        args=[]
        for i,item in enumerate(group):
            x,y,w,h=item['area']
            first,last=item['primeiro'],item['ultimo']
            block=28
            name=f'plano-{base+i+1:02d}'
            n=len(item['quadros'])
            cols=min(4,n)
            rows=(min(block,n)+cols-1)//cols
            item['folhas']=[f'{name}-{j+1:02d}.jpg' for j in range((n+block-1)//block)]
            pick=(f"between(n,{first},{last})*(not(mod(n-{first},7))"
                  f"+eq(n,{item['meio']})+eq(n,{last}))")
            graph.append(f"[i{i}]select='{pick}',crop={w}:{h}:{x}:{y},"
                         "scale=336:336:force_original_aspect_ratio=decrease:force_divisible_by=2,"
                         f"pad=336:336:(ow-iw)/2:(oh-ih)/2,setsar=1,tile={cols}x{rows}:padding=2[o{i}]")
            args+=['-map',f'[o{i}]','-fps_mode','passthrough','-q:v','2','-threads','1',
                   str(out/(name+'-%02d.jpg'))]
        subprocess.run(['ffmpeg','-v','error','-nostdin','-xerror','-n','-i',str(video),
                        '-filter_complex_threads','2','-filter_complex',';'.join(graph),*args],check=True)
    files=[f for item in items for f in item['folhas']]
    if sorted(files)!=sorted(p.name for p in out.glob('*.jpg')):
        raise ValueError('Folhas incompletas')
    receipt=dict(master=hash_file(video),planos=items,arte='PENDENTE',publicar=False,
                 amostras=sum(len(s['quadros']) for s in items),
                 limite='Amostras da área marcada. Conferir também a tela inteira e os quadros entre amostras.')
    (out/'detalhes.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    print(len(files),'folhas,',receipt['amostras'],'amostras, arte pendente')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    for key in ['roteiro','areas','master','saida']:
        parser.add_argument(key,type=Path)
    a=parser.parse_args()
    try:
        gerar(ler(a.roteiro),ler(a.areas),a.master,a.saida)
    except (KeyError,TypeError,ValueError,IndexError,OSError,subprocess.CalledProcessError) as exc:
        print('NZ • Rever detalhes —',exc,file=sys.stderr)
        raise SystemExit(2)
