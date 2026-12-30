"""Junta provas Toon-POV sem duplicar frames e entrega uma guia privada para a Geo."""
import argparse
import json
from pathlib import Path
import subprocess
import sys
import tempfile
from fractions import Fraction

from nz_falas import guia
from nz_originalidade import ler
from nz_prova import ffinfo, hash_file


def legenda(sec):
    minutos,ms=divmod(round(sec*1000),60000)
    segundos,ms=divmod(ms,1000)
    return f'{minutos//60:02}:{minutos%60:02}:{segundos:02},{ms:03}'


def montar(planos):
    if not planos or any(p.get('tipo')!='prova' or p.get('motor')!='toon-pov' for p in planos):
        raise ValueError('Use provas do mesmo motor Toon-POV')
    shots=[s for p in planos for s in p['planos']]
    if not shots or len({p['id'] for p in shots})!=len(shots):
        raise ValueError('Os IDs de plano precisam ser únicos no conjunto')
    if any(type(p['frames'])!=int or p['frames']<=0 for p in shots):
        raise ValueError('Plano sem duração válida')
    if any('escolha' in p for p in shots[:-1]) or shots[-1].get('escolha',['USAR','GUARDAR'])!=['USAR','GUARDAR']:
        raise ValueError('Uma escolha USAR ou GUARDAR só pode encerrar a montagem')
    result=dict(motor='toon-pov',tipo='prova',titulo=planos[0]['titulo'],
                tema=' / '.join(p['tema'] for p in planos),planos=shots)
    falas=list(guia(result))
    texto='\n\n'.join(f"{i}\n{legenda(f['inicio'])} --> {legenda(f['fim'])}\n"
                     f"{f['pessoa'].capitalize()} — {f['texto']}" for i,f in enumerate(falas,1))
    return result,falas,texto+'\n'


def assinatura(path,count):
    v=ffinfo(path)
    if ((v['codec_name'],v['width'],v['height'])!=('h264',1080,1920)
            or int(v['nb_frames'])!=count or Fraction(v['r_frame_rate'])!=30
            or Fraction(v['avg_frame_rate'])!=30 or abs(float(v['duration'])-count/30)>.001):
        raise ValueError('Formato, cadência ou duração divergente em '+path.name)
    return tuple(v.get(key) for key in ('pix_fmt','profile','level','color_range','color_space',
                         'color_transfer','color_primaries','time_base','sample_aspect_ratio'))


def juntar(pares,dest):
    planos=[ler(plan) for plan,_ in pares]
    combined,falas,srt=montar(planos)
    meta=[]
    for plan,(_,p) in zip(planos,pares):
        frames=sum(s['frames'] for s in plan['planos'])
        meta.append(dict(arquivo=p.name,quadros=frames,sha256=hash_file(p),video=assinatura(p,frames)))
    if len({m['video'] for m in meta})!=1:
        raise ValueError('Os arquivos divergem em perfil, tempo, geometria ou cor')
    total=sum(m['quadros'] for m in meta)
    dest.mkdir(parents=True,exist_ok=False)
    out=dest/'montagem-muda.mp4'
    with tempfile.TemporaryDirectory(dir=dest) as tmp:
        pasta=Path(tmp)
        entries=[]
        for i,(_,video) in enumerate(pares):
            local=pasta/f'cena-{i}.mp4'
            local.symlink_to(video.resolve(strict=True))
            entries.append('file '+local.name)
        lista=pasta/'lista.txt'
        lista.write_text('\n'.join(entries)+'\n',encoding='ascii')
        subprocess.run(['ffmpeg','-v','error','-nostdin','-xerror','-n','-f','concat','-safe','1',
                        '-i',str(lista),'-map','0:v:0','-an','-c:v','copy','-movflags','+faststart',str(out)],check=True)
    if assinatura(out,total)!=meta[0]['video']:
        raise ValueError('Parâmetros divergentes na montagem')
    for name,content in [('plano',combined),('guia',dict(quadros=total,segundos=total/30,
                   falas=falas,entradas=meta,sha256=hash_file(out),publicar=False))]:
        (dest/(name+'.json')).write_text(json.dumps(content,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    (dest/'gravacao.srt').write_text(srt,encoding='utf8')
    print(total,'quadros,',len(falas),'falas. A guia é para gravação, a imagem já contém texto.')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('saida',type=Path)
    parser.add_argument('--peca',nargs=2,type=Path,metavar=('PLANO','VIDEO'),action='append',required=True)
    a=parser.parse_args()
    try:
        juntar(a.peca,a.saida)
    except (ValueError,KeyError,TypeError,OSError,subprocess.CalledProcessError) as exc:
        print('Montagem interrompida —',exc,file=sys.stderr)
        raise SystemExit(2)
