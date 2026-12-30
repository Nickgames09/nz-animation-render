"""Relaciona vídeo, roteiro e relatório técnico. Gera folhas dos cortes para a Geo."""
import argparse
from fractions import Fraction
import hashlib
import json
from pathlib import Path
import subprocess

from nz_editorial import freeze
from nz_originalidade import bases, comparar, ler


def hash_file(path):
    with path.open('rb') as fp:
        return hashlib.file_digest(fp,'sha256').hexdigest()


def ffinfo(video):
    data=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams',
                                              '-of','json',str(video)]))
    return next(s for s in data['streams'] if s['codec_type']=='video')


def cuts(plan):
    n=0
    for p in plan['planos']:
        frames=p['frames']
        if type(frames)!=int or frames<=0:
            raise ValueError('Quadros inválidos')
        yield {'id':p['id'],'primeiro':n,'meio':n+frames//2,'ultimo':n+frames-1}
        n+=frames


def sheet(video,shots,out):
    for j in range(0,len(shots),6):
        frames={s[key] for s in shots[j:j+6] for key in ('primeiro','meio','ultimo')}
        choose='+'.join(f'eq(n\\,{n})' for n in sorted(frames))
        rows=min(6,len(shots)-j)
        target=out/('cortes-%02d.jpg'%(j//6+1))
        subprocess.run(['ffmpeg','-v','error','-nostdin','-xerror','-n','-i',str(video),
                        '-vf',f'select={choose},scale=270:480,tile=3x{rows}:padding=2',
                        '-frames:v','1','-q:v','2',str(target)],check=True)
        if not target.is_file():
            raise ValueError('Folha ausente')


def review(plan,original,master,folder,previous,out):
    shots=list(cuts(plan))
    if not shots:
        raise ValueError('Sem planos')
    total=shots[-1]['ultimo']+1
    proxy=folder/'celular.mp4'
    report=ler(folder/'QA.json')
    failures=[]
    inputs={}
    for kind,file,res in [('motor',original,(1080,1920)),('master',master,(1080,1920)),
                          ('celular',proxy,(720,1280))]:
        v=ffinfo(file)
        if (v['width'],v['height'])!=res or int(v.get('nb_frames',0))!=total:
            failures.append(kind+' tamanho ou total de quadros')
        if any(Fraction(v[k])!=30 for k in ('avg_frame_rate','r_frame_rate')):
            failures.append(kind+' cadência')
        inputs[kind]=hash_file(file)
    editorial=comparar(plan,bases()+previous)
    if editorial['alertas']:
        failures.append('Revisar possível cópia')
    if report.get('tecnica')!='OK' or report.get('quadros')!=total:
        failures.append('QA do acabamento ausente, divergente ou em revisão')
    if report.get('publicacao') is not False:
        failures.append('Prova deve ficar bloqueada')
    frozen=freeze(master)
    if frozen['estado']!='SEM_ALERTA_DETECTADO':
        failures.append('Rever congelamento ou quadro preto')
    out.mkdir(parents=True,exist_ok=False)
    if int(ffinfo(proxy)['nb_frames'])==total:
        sheet(proxy,shots,out)
    data=dict(titulo=plan['titulo'],quadros=total,fps=30,cortes=shots,
              assinaturas=inputs,qa_sha256=hash_file(folder/'QA.json'),
              plano_sha256=hashlib.sha256(json.dumps(plan,sort_keys=True).encode()).hexdigest(),
              originalidade=editorial,movimento=frozen,pendencias=failures,
              arte='PENDENTE',publicar=False,
              limite='Conferir boca, rosto, pés, contato, cenário e legenda em cada corte. Verificar áudio e autoria à parte.')
    (out/'prova.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    print(plan['titulo'],total,'quadros',len(shots),'planos',failures or 'sem alerta técnico','arte pendente')
    return 2 if failures else 0


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    for name in ('plano','original','master','pasta_qa','saida'):
        parser.add_argument(name,type=Path)
    parser.add_argument('--anterior',type=Path,action='append',default=[])
    a=parser.parse_args()
    raise SystemExit(review(ler(a.plano),a.original,a.master,a.pasta_qa,
                            [ler(f) for f in a.anterior],a.saida))
