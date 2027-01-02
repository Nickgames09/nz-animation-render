"""Recibo local para revisão. Nenhum envio ou aprovação automática."""
import argparse, hashlib, json, re, subprocess
from fractions import Fraction
from pathlib import Path

def run(*args):
    return subprocess.check_output(args, text=True)

def audit(src, profile, branch, commit, run_id, out):
    if not re.fullmatch('[0-9a-f]{40}', commit) or run_id < 1 or not branch.strip():
        raise ValueError('Origem incompleta')
    w,h,fps={'proxy':(720,1280,30),'galeria':(720,1280,60),
             'master':(1080,1920,30),'dark-h':(1920,1080,30),'dark-v':(1080,1920,30)}[profile]
    probe=json.loads(run('ffprobe','-v','error','-show_streams','-of','json',src))
    video,=[s for s in probe['streams'] if s['codec_type']=='video']
    audio=any(s['codec_type']=='audio' for s in probe['streams'])
    if (video['width'],video['height'],Fraction(video['avg_frame_rate']))!=(w,h,fps):
        raise ValueError('Resolução ou cadência divergente')
    if profile.startswith(('master','dark')) and not audio:
        raise ValueError('Áudio ausente')
    colors=[video.get(k,'unknown') for k in ('color_space','color_transfer','color_primaries')]
    if not profile.startswith('dark') and colors!=['bt709']*3:
        raise ValueError('Cor fora de BT.709')
    ff=['ffmpeg','-nostdin','-v','error','-xerror','-i',src]
    run(*ff,'-map','0:v','-map','0:a?','-f','null','-')
    rows=run(*ff,'-map','0:v','-fps_mode','passthrough','-f','framemd5','-').splitlines()
    frames=[r.split(',')[-1].strip() for r in rows if not r.startswith('#')]
    if len(frames)!=int(video['nb_frames']) or len(set(frames))<2:
        raise ValueError('Quadros ausentes ou imagem estática')
    out.mkdir(parents=True,exist_ok=False)
    run(*ff,'-vf',f"select='not(mod(n,{max(1,len(frames)//12)}))',scale=240:-2,tile=4x3",'-frames:v','1',out/'quadros.jpg')
    result=dict(arquivo=src.name,sha256=hashlib.file_digest(src.open('rb'),'sha256').hexdigest(),
        perfil=profile,branch=branch,commit=commit,run=run_id,quadros=len(frames),distintos=len(set(frames)),
        largura=w,altura=h,fps=fps,cor=colors,audio=audio,decodificacao='OK',
        qa_artistico='PENDENTE',voz_e_sincronia='NAO_VERIFICADAS',publicacao=False)
    (out/'recibo.json').write_text(json.dumps(result,indent=2)+'\n')
    return result

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('src',type=Path)
    p.add_argument('profile',choices=['proxy','galeria','master','dark-h','dark-v'])
    p.add_argument('branch')
    p.add_argument('commit')
    p.add_argument('run_id',type=int)
    p.add_argument('out',type=Path)
    print(json.dumps(audit(**vars(p.parse_args()))))
