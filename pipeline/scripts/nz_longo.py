"""Monta capítulos e recortes de revisão de um master 16:9 da NZ."""
import argparse,json
from pathlib import Path
from nz_acabamento import probe,FF,run

def exigir(ok,msg):
    if not ok:
        raise ValueError(msg)

def validar(d,tempo):
    exigir(480<=tempo<=720,'Duração fora de 8–12 min')
    fontes=d['fontes']
    exigir(bool(fontes),'Sem fontes')
    for f in fontes:
        exigir(all(isinstance(f.get(k),str) and f[k].strip() for k in ('item','origem','autor','licenca','comprovante')) and f.get('conferido') is True,'Fonte incompleta ou pendente')
    cap=d['capitulos']
    exigir(cap and cap[0]['inicio']==0,'Capítulos devem iniciar em zero')
    for c,end in zip(cap,[x['inicio'] for x in cap[1:]]+[tempo]):
        exigir(90<=end-c['inicio']<=150 and c['titulo'].strip() and not any(k in c['titulo'] for k in '\r\n=;#\\'),'Título ou duração de capítulo inválidos')
    exigir(3<=len(d['cortes'])<=5,'Forneça de 3 a 5 cortes')
    prev=0
    for c in d['cortes']:
        exigir(prev<=c['inicio'] and 35<=c['duracao']<=55 and c['inicio']+c['duracao']<=tempo,'Intervalo de corte inválido ou sobreposto')
        exigir(0<=c['foco']<=1,'Foco horizontal fora do quadro')
        prev=c['inicio']+c['duracao']

def main():
    p=argparse.ArgumentParser(description=__doc__)
    for arg in ('video','plano','saida'):
        p.add_argument(arg,type=Path)
    a=p.parse_args()
    v,s,t=probe(a.video)
    exigir(v and (v['width'],v['height'])==(1920,1080) and s,'Use master 1920×1080 com áudio')
    d=json.loads(a.plano.read_text(encoding='utf8'))
    t=float(v['duration'])
    validar(d,t)
    out=a.saida
    out.mkdir(parents=True,exist_ok=False)
    fontes=['# Registro fornecido pela produção','Conferência humana obrigatória. O script verifica o preenchimento.']
    for f in d['fontes']:
        fontes.append(' • '.join(f[k] for k in ('item','autor','origem','licenca','comprovante')))
    (out/'fontes-e-licencas.md').write_text('\n\n'.join(fontes)+'\n',encoding='utf8')
    meta=out/'capitulos.ffmeta'
    linhas=[';FFMETADATA1']
    for c,end in zip(d['capitulos'],[x['inicio'] for x in d['capitulos'][1:]]+[t]):
        linhas.extend(['[CHAPTER]','TIMEBASE=1/1000',f"START={round(c['inicio']*1000)}",f"END={round(end*1000)}","title="+c['titulo']])
    meta.write_text('\n'.join(linhas)+'\n',encoding='utf8')
    run(*FF,'-i',a.video,'-f','ffmetadata','-i',meta,'-map','0:v:0','-map','0:a:0','-map_chapters',1,'-c','copy','-movflags','+faststart',out/'longo.mp4')
    for i,c in enumerate(d['cortes'],1):
        # Janela exata 9:16 em pixels pares, foco normalizado escolhido por plano.
        x=max(0,min(1326,round((1920*c['foco']-297)/2)*2))
        run(*FF,'-ss',c['inicio'],'-i',a.video,'-t',c['duracao'],'-map','0:v:0','-map','0:a:0','-map_chapters','-1',
            '-vf',f'crop=594:1056:{x}:12,scale=1080:1920:flags=lanczos,setsar=1','-c:v','libx264','-preset','veryfast','-threads',4,
            '-crf',18,'-g',60,'-pix_fmt','yuv420p','-c:a','aac','-ar',48000,'-ac',2,'-b:a','224k','-movflags','+faststart',out/f'corte-{i}.mp4')
    print('REVISAR enquadramento, legendas, áudio e direitos. Cortes ampliados a partir do master horizontal.')
if __name__=='__main__':
    main()
