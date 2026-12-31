"""Compila no clone efêmero, preservando apenas as interfaces NZ pinadas."""
import hashlib
import json
import math
import re
import shutil
import sys
from pathlib import Path

HERE=Path(__file__).resolve().parent


def validate_blocking(plan,p):
    candidate=plan.get('qa_blocking')=='candidate'
    if not candidate:
        if 'qa_blocking' in plan or 'blocking' in p: raise ValueError('Modo de blocking desconhecido/sem ativação')
        return
    q=p.get('blocking')
    if not isinstance(q,dict) or set(q)!={'required','margin','minGap','maxBottom','contacts'}:
        raise ValueError('Plano candidato requer contrato blocking completo')
    camera=p['camera']; expected={a['id'] for a in p['atores'] if camera['plano']!='solo' or abs(a['x']-camera['x'])<.2}
    def safeid(i):return isinstance(i,str) and re.fullmatch(r'[a-z][a-z0-9_-]{0,47}',i) and i not in ('constructor','prototype','__proto__')
    def number(v,lo,hi):return type(v) in (int,float) and math.isfinite(v) and lo<=v<=hi
    ids=q['required']
    if not isinstance(ids,list) or not ids or not all(safeid(i) for i in ids) or len(ids)!=len(set(ids)) or set(ids)!=expected:
        raise ValueError('Elenco obrigatório diverge do blocking editorial')
    # Per-shot, but no zero-gap / permissive full-screen bypass; the caption is at y=.77.
    if not (number(q['margin'],.015,.20) and number(q['minGap'],.01,.20) and number(q['maxBottom'],.40,.73)):
        raise ValueError('Limiares do blocking fora da faixa de Roundfolk')
    contacts=q['contacts']; windows={}
    if not isinstance(contacts,list) or len(contacts)>64:raise ValueError('Contatos inválidos')
    for c in contacts:
        if not isinstance(c,dict) or set(c)!={'pair','from','to','reason','maxOverlapFraction'}:raise ValueError('Contato inválido')
        pair=c['pair']; a,b=c['from'],c['to']; reason=c['reason']
        if not (isinstance(pair,list) and len(pair)==2 and all(safeid(i) and i in expected for i in pair) and pair[0]!=pair[1]
                and number(a,0,p['frames']/30) and number(b,0,p['frames']/30) and a<b and isinstance(reason,str) and 0<len(reason.strip())<=200 and len(reason)<=200
                and number(c['maxOverlapFraction'],0,.25)):
            raise ValueError('Contato de blocking fora do plano')
        key=tuple(sorted(pair)); prior=windows.setdefault(key,[])
        if any(max(a,x)<min(b,y) for x,y in prior):raise ValueError('Contatos conflitantes')
        prior.append((a,b))


def validate(plan,cast):
    if plan['motor']!='toonshorts-roundfolk' or plan['tipo']!='prova':
        raise ValueError('Exige prova Roundfolk')
    times=[]
    seen=set()
    offset=0
    for p in plan['planos']:
        if type(p['frames'])!=int or p['frames']<1:
            raise ValueError('Duração de plano')
        if p['id'] in seen:
            raise ValueError('ID de plano repetido')
        seen.add(p['id'])
        camera=p['camera']
        if (camera['move'] not in ('in','out','left') or not math.isfinite(camera['x'])
            or not math.isfinite(camera['z']) or camera['z']<=.21):
            raise ValueError('Câmera fora do domínio')
        for key,lo,hi in (('y',.3,2.2),('target_y',.2,1.4),('target_z',-.8,.8),('travel',0,.5),('pan',0,.4)):
            if key in camera and (type(camera[key]) not in (int,float) or not math.isfinite(camera[key]) or not lo<=camera[key]<=hi):
                raise ValueError('Parâmetro de câmera fora do domínio: '+key)
        if len({a['id'] for a in p['atores']})!=len(p['atores']):
            raise ValueError('Ator repetido')
        if camera['plano']=='solo' and sum(abs(a['x']-camera['x'])<.2 for a in p['atores'])!=1:
            raise ValueError('Câmera solo requer um ator no enquadramento')
        if any(not 0<=a.get('atraso',0)<p['frames']/30 for a in p['atores']):
            raise ValueError('O gesto deve começar dentro do plano')
        times.append(offset/30)
        offset+=p['frames']
        if not p['atores'] or any(a['id'] not in cast for a in p['atores']):
            raise ValueError('Elenco ausente')
        if p['camera']['plano'] not in ('dupla','solo') or not 0<=p['destaque']<len(p['texto'].split()):
            raise ValueError('Plano ou destaque inválido')
        validate_blocking(plan,p)
    if not (6<=len(times) and 0<offset<=3600):
        raise ValueError('Revisar duração e planos')
    return times,offset


def compile_scene(src,plan,cast):
    # O workflow usa #14. Aceitar #20 somente se a base já estiver na revisão conferida.
    base=hashlib.sha256(src.encode()).hexdigest()
    patch14='68e5534662d916dc6f5d1c52883dacbf78fe150642e18a46d2be2522f6dc2452'
    patch20='fcfdc001c9b5fbfdd3adf1f752b757718a892e5e14367619703f7a40fced77de'
    if base not in (patch14,patch20):
        raise ValueError('Revisar as interfaces do film.js antes de adaptar')
    times,offset=validate(plan,cast)
    def section(a,b):
        return src[src.index(a):src.index(b,src.index(a))]
    # Reaproveita a abertura e o pós da peça. O bloco narrativo antigo não é importado.
    candidate=plan.get('qa_blocking')=='candidate'
    code=src[:src.index('window.DUR=')]
    if candidate:code+="import {checkFrame} from './nz-blocking-contract.mjs';\nimport {projectedBounds} from './nz-blocking-three-adapter.mjs';\n"
    code+=f'window.DUR={offset/30};\nexport const SHOTS={json.dumps(times)};\n'
    code+='const PLAN='+json.dumps(plan,ensure_ascii=False)+';\nconst CAST='+json.dumps(cast)+';\n'
    code+=section('const canvas =','const world =')
    code+=(HERE/'palco.js').read_text()
    if base==patch20:
        code+='\nfor(const actor of Object.values(troupe))outline(actor);\n'
    code+='\nfunction draw(t,preflight=false){play(t);scene.updateMatrixWorld(true);const k=0;\n'
    code+=section('const c = (window.CAM_OVERRIDE','const k = camShake')
    if candidate:
        code+=section('camera.fov =','  const pc = post.common')
        code+='if(preflight)return roundfolkBlocking(t);\n'
        code+=section('  const pc = post.common','  // overlay:')
    else:code+=section('camera.fov =','  // overlay:')
    code+='octx.clearRect(0,0,W,H);caption(t);}\n'
    code+=section('renderer.compile(scene, camera);','window.__state=')
    code+='window.__state={troupe,camera,shotCam};\n'
    code+='window.blockingEnabled='+('true' if candidate else 'false')+';\n'
    if candidate:code+='window.blockingPreflight=(t)=>draw(t,true);window.blockingShots=SHOTS;\n'
    return code,offset


if __name__=='__main__':
    target=Path(sys.argv[1])
    source=Path(sys.argv[2])
    plan=json.loads(source.read_text())
    made,frames=compile_scene(target.read_text(),plan,
                              json.loads((HERE/'elenco.json').read_text()))
    if plan.get('qa_blocking')=='candidate':
        qa=HERE.parent.parent/'pipeline'/'qa'
        for filename in ('blocking-contract.mjs','blocking-three-adapter.mjs'):
            shutil.copyfile(qa/filename,target.parent/('nz-'+filename))
    shutil.copyfile(HERE/'preflight.mjs',target.parent/'nz-blocking-preflight.mjs')
    target.write_text(made)
    print(frames)
