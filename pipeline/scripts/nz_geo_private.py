"""Fluxo privado de revisão Toon-POV: direção + voz autorizada -> master e QA.
Não envia nada, não baixa dependências e não publica; reutiliza o motor fixado.
"""
from __future__ import annotations
import argparse,array,hashlib,json,math,os,re,runpy,shutil,subprocess,sys,tarfile,tempfile,wave
from pathlib import Path
from nz_geo_voice import prepare,finalize,write_json,digest,decode,private,RATE,FPS
from nz_falas import activity,pcm,guia,RATE as SPEECH_RATE

ROOT=Path(__file__).resolve().parents[2]
NZ=ROOT/'engines/toon-pov/nz'
PIN='2cd881e91c67aa8e9ecacf529e33a2cb36778ba9'
FIELDS={'inicio','fim','texto','destaque'}

def checked_private(path):
    p=private(Path(path))
    # Also reject any other actual checkout, even when it isn't the NZ checkout.
    parent=p if p.is_dir() else p.parent
    while not parent.exists(): parent=parent.parent
    check=subprocess.run(['git','-C',str(parent),'rev-parse','--is-inside-work-tree'],capture_output=True,text=True)
    if check.returncode==0 and check.stdout.strip()=='true':
        raise ValueError('Material privado precisa ficar fora de qualquer checkout Git')
    return p

def validate_runtime(path):
    p=Path(path).resolve(strict=True)
    git=subprocess.run(['git','-C',str(p),'rev-parse','HEAD'],capture_output=True,text=True)
    if git.returncode or git.stdout.strip()!=PIN: raise ValueError('Use o motor original no PIN autorizado')
    pkg=p/'node_modules/playwright/package.json'
    if not pkg.is_file() or json.loads(pkg.read_text())['version']!='1.58.0':
        raise ValueError('Dependência Playwright 1.58.0 do lockfile ainda não está disponível; preparar ambiente autorizado')
    return p

def parse_captions(plan, rows):
    if not isinstance(rows,list) or not 1<=len(rows)<=400:raise ValueError('Legendas precisam ser uma lista de 1–400 marcas')
    frames=sum(p['frames'] for p in plan['planos'])
    shots=[];start=0
    for shot in plan['planos']:
        end=start+shot['frames']/FPS;shots.append((shot['id'],start,end));start=end
    grouped={p['id']:[] for p in plan['planos']};last=0.
    for row in rows:
        if not isinstance(row,dict) or set(row)!=FIELDS:raise ValueError('Campos de legenda inválidos')
        a,b,s,h=(row[k] for k in ('inicio','fim','texto','destaque'))
        if any(type(v) not in (int,float) or not math.isfinite(v) for v in (a,b)) or not last<=a<b<=frames/FPS+1e-6:
            raise ValueError('Legendas fora de ordem, sobrepostas ou além do episódio')
        if not isinstance(s,str) or not 1<=len(s.split())<=5 or len(s)>65 or type(h) is not int or not 0<=h<len(s.split()):
            raise ValueError('Legenda precisa de 1–5 palavras e destaque válido')
        candidates=[(key,start) for key,start,end in shots if a>=start-1e-6 and b<=end+1e-6]
        if len(candidates)!=1:raise ValueError('Divida a legenda que cruza o corte')
        key,start=candidates[0]
        grouped[key].append({'inicio':round(a-start,5),'fim':round(b-start,5),'texto':s,'destaque':h})
        last=b
    return grouped

def prep_narration(source, narration, dest):
    """Uma narração seca, já alinhada no roteiro. Boca só nos trechos diretos."""
    plan=json.loads(source.read_text())
    stage=runpy.run_path(str(NZ/'preparar.py'));frames=stage['validate'](plan)
    data=decode(narration);goal=frames*RATE//FPS
    if not data or len(data)>goal:raise ValueError('Narração maior que o episódio ou ausente')
    data.extend(array.array('h',[0])*(goal-len(data)))
    dest.mkdir(parents=True,exist_ok=False);dry=dest/'voz-seca.wav'
    with wave.open(str(dry),'wb') as w:
        w.setparams((1,2,RATE,0,'NONE','not compressed'))
        if sys.byteorder!='little':data.byteswap()
        w.writeframes(data.tobytes())
    samples=pcm(dry);n=0;count=0
    for shot in plan['planos']:
        start=round(n* SPEECH_RATE/FPS);n+=shot['frames']
        if not shot.get('fala'):continue
        marks=[]
        for a,b in shot['boca']:
            clip=samples[start+round(a*SPEECH_RATE):start+round(b*SPEECH_RATE)]
            try:reg=activity(clip)
            except ValueError as e:raise ValueError(shot['id']+' — marca de fala sem voz: '+str(e)) from e
            marks.extend([[round(a+x,5),min(b,round(a+y,5))] for x,y in reg])
        shot['boca']=marks
        if shot.get('escolha') and shot.get('escolha_entrada',0)<marks[-1][1]+.08:
            shot['escolha_entrada']=round(marks[-1][1]+.08,4)
        count+=1
    stage['validate'](plan)
    sync=dest/'direcao-sync.json';write_json(sync,plan)
    write_json(dest/'recibo-privado.json',{'sha256_direcao_origem':digest(source),'sha256_direcao_sync':digest(sync),'sha256_voz_privada':digest(dry),'frames':frames,'fps':FPS,'falas':count,'publicacao':False,'metodo':'energia dentro de marcas de diálogo fornecidas; revisão fonética pendente'})
    write_json(dest/'guia-real.json',list(guia(plan)))

def make_runtime(engine,dest,chromium):
    dest.mkdir()
    with tempfile.TemporaryFile() as tar:
        subprocess.run(['git','-C',str(engine),'archive',PIN],check=True,stdout=tar)
        tar.seek(0)
        with tarfile.open(fileobj=tar,mode='r:') as tf: tf.extractall(dest,filter='data')
    (dest/'node_modules').symlink_to(engine/'node_modules',target_is_directory=True)
    subprocess.run([sys.executable,str(NZ/'figurino.py'),str(dest)],check=True)
    if chromium:
        r=dest/'tools/render.mjs';s=r.read_text()
        check='chromium.launch({ args:'
        if s.count(check)!=1:raise ValueError('API do motor divergente')
        r.write_text(s.replace(check,'chromium.launch({ executablePath: process.env.NZ_CHROMIUM, args:'))
    return dest

def run_episode(a):
    from nz_acabamento import probe
    source=Path(a.plano).resolve(strict=True)
    work=checked_private(a.trabalho)
    engine=validate_runtime(a.motor)
    # No private inputs read from or written to any checkout.
    for key in ('falas','narracao','legendas','musica','efeitos'):
        v=getattr(a,key)
        if v:setattr(a,key,checked_private(v).resolve(strict=True))
    stage=runpy.run_path(str(NZ/'preparar.py'))
    original=json.loads(source.read_text());stage['validate'](original)
    if original['tipo']!='episodio' and not a.prova:raise ValueError('Use --prova apenas para ensaio de revisão')
    history_path=NZ/'__novo__.json'
    if a.revisao_de:
        if not re.fullmatch(r'[a-z][a-z0-9_-]{0,45}',a.revisao_de):raise ValueError('Slug da revisão inválido')
        history_path=NZ/(a.revisao_de+'.json')
        baseline=json.loads(history_path.read_text())
        if any(baseline[k]!=original[k] for k in ('titulo','tema','motor','tipo')):
            raise ValueError('Revisão precisa manter a identidade da peça existente; para tema novo não use --revisao-de')
    previous=[p for p in stage['historico'](history_path) if p!=original]
    stage['compare'](original,previous)
    work.mkdir(parents=True,exist_ok=False)
    sync=work/'sync'
    if a.falas:prepare(source,a.falas,sync)
    else:prep_narration(source,a.narracao,sync)
    direction=sync/'direcao-sync.json';plan=json.loads(direction.read_text())
    if a.legendas:
        caps=parse_captions(plan,json.loads(a.legendas.read_text()))
        for shot in plan['planos']:shot['legendas_privadas']=caps[shot['id']]
        write_json(direction,plan)
        receipt=json.loads((sync/'recibo-privado.json').read_text());receipt['sha256_direcao_sync']=digest(direction);write_json(sync/'recibo-privado.json',receipt)
    piece=work/'piece';stage['prepare'](plan,piece,previous)
    if a.legendas:
        s=piece/'story.js';code=s.read_text()
        old="}else if(p.texto && t>=(p.entrada??0) && t<(p.saida??S.dur)){"
        new="""}else if(Array.isArray(p.legendas_privadas)){
          const cap=p.legendas_privadas.find(m=>t>=m.inicio && t<m.fim);
          if(cap)textLine(c,cap.texto.toLocaleUpperCase('pt-BR').split(' '),H*.763,74,cap.destaque);
        }else if(p.texto && t>=(p.entrada??0) && t<(p.saida??S.dur)){"""
        if code.count(old)!=1:raise ValueError('Integração de legenda local divergente')
        s.write_text(code.replace(old,new))
    kit=make_runtime(engine,work/'kit',a.chromium)
    env=os.environ.copy()
    if a.chromium:env['NZ_CHROMIUM']=str(a.chromium.resolve(strict=True))
    base=['node',str(kit/'bin/toon-pov.mjs')]
    flags=['--format','9:16','--no-gpu']
    for name,cmd in [('check',[*base,'check',str(piece),*flags]),('render',[*base,'export',str(piece),str(work/'bruto.mp4'),'--workers',str(a.workers),'--no-audio',*flags])]:
        with (work/(name+'.log')).open('w') as log:subprocess.run(cmd,check=True,stdout=log,stderr=subprocess.STDOUT,env=env)
    raw=work/'bruto.mp4';master=work/'master-bt709.mp4'
    v,au,duration=probe(raw);frames=sum(p['frames'] for p in plan['planos'])
    if au or not v or v['nb_frames']!=str(frames) or abs(duration-frames/FPS)>.04:raise ValueError('Render mudo fora do contrato')
    runpy.run_path(str(ROOT/'scripts/nz_geo_color.py'))['convert'](raw,master)
    local={'schema':1,'motor':'toon-pov','engine_pin':PIN,'frames':frames,'fps':FPS,'sha256_peca':digest(direction),'sha256_master':digest(master),'publicacao':False,'estado_audio':'aguarda_mix_privado','origem':'render_local_privado'}
    receipt=work/'recibo-render-local.json';write_json(receipt,local)
    result=finalize(sync,master,receipt,a.musica,a.efeitos,work/'entrega')
    return result

def cli():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--plano',type=Path,required=True);p.add_argument('--motor',type=Path,required=True,help='Checkout local fixado, dependências prontas')
    p.add_argument('--trabalho',type=Path,required=True);g=p.add_mutually_exclusive_group(required=True)
    g.add_argument('--falas',type=Path);g.add_argument('--narracao',type=Path)
    p.add_argument('--legendas',type=Path,help='JSON privado de trechos alinhados a cortes')
    p.add_argument('--musica',type=Path,required=True);p.add_argument('--efeitos',type=Path,required=True)
    p.add_argument('--chromium',type=Path);p.add_argument('--workers',type=int,choices=range(1,5),default=3)
    p.add_argument('--prova',action='store_true');p.add_argument('--revisao-de',help='Slug público existente; só revisão artística autorizada da mesma peça');a=p.parse_args()
    print(run_episode(a))
if __name__=='__main__':cli()
