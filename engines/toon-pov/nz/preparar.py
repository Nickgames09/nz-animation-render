"""Compila a direção da Geo para o contrato piece/voice/story do Toon-POV NZ."""
import argparse
import json
import runpy
import re
import shutil
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
FPS = 30


def read(path):
    return json.loads(path.read_text(encoding='utf8'))


def require(ok, msg):
    if not ok:
        raise ValueError(msg)


def validate(plan):
    require(plan['tipo'] == 'prova' and plan['motor'] == 'toon-pov', 'Este adaptador é de prova Toon-POV')
    shots = plan['planos']
    require(len(shots) >= 6 and len({p['fundo'] for p in shots}) > 1, 'Variar planos e cenários')
    ids = set()
    cast = read(HERE/'elenco.json')
    for p in shots:
        tag = p['id']
        require(re.fullmatch('[a-z][a-z0-9_]{0,40}',tag) and tag not in ids and
                tag not in ('constructor', 'prototype'), 'ID de plano inválido')
        ids.add(tag)
        require(type(p['frames']) is int and p['frames'] > 0, tag+' duração')
        dur = p['frames']/FPS
        require(p['acao'].strip() and p['fundo'] in ('telhados','torre','baia','olho','nuvens','galeria','selo'), tag+' cenário ou ação')
        words = p['texto'].split()
        require(2 <= len(words) <= 5 and 0 <= p['destaque'] < len(words), tag+' legenda')
        require(p['camera']['plano'] in ('fs','ms','cu','mcu','ws','xcu') and
                p['camera']['move'] in ('in','out','left','right'), tag+' câmera')
        actors = [a['id'] for a in p['atores']]
        require((actors or 'caixa' in p['camera']) and len(set(actors)) == len(actors), tag+' elenco')
        if 'escolha' in p:
            require(p is shots[-1] and p['escolha']==['USAR','GUARDAR'] and not p.get('nivel')
                    and not p.get('fala'),tag+' voto somente no fim, sem diálogo ou placa concorrente')
        if p.get('fala'):
            require(p['fala'] in actors and p.get('boca'),tag+' sem intérprete/tempos')
            last = 0
            for start,end in p['boca']:
                require(last <= start < end <= dur, tag+' boca fora do plano')
                last = end
        for a in p['atores']:
            require(a['id'] in cast and a.get('objeto') in (None,'chave','luneta'),tag+' ficha/objeto')
            for at,key,v,*opt in a['atuacao']:
                require(key in ('rosto','pose','virar','cabeca','olhar','postura','andar','correr'),tag+' movimento')
                require(0 <= at < dur and (not opt or 0 < opt[0] <= dur-at+1e-6),tag+' gesto fora de tempo')
    frames=sum(p['frames'] for p in shots)
    require(frames <= 30*120, 'Dividir a prova em peças menores')
    return frames


def compare(plan, previous):
    mod=runpy.run_path(str(ROOT/'pipeline/scripts/nz_originalidade.py'))
    result=mod['comparar'](plan,mod['bases']()+previous)
    require(not result['alertas'], 'Revisar semelhanças '+str(result['alertas']))
    print('Comparação estrutural com',result['comparados'],'referências. Arte pendente.')


def prepare(plan, dest, previous=()):
    frames = validate(plan)
    compare(plan,list(previous))
    lines,offset = [],0
    for p in plan['planos']:
        start = offset/FPS
        offset += p['frames']
        end = offset/FPS
        tokens = p['texto'].split()
        # Marcas editoriais da legenda, sem alegar alinhamento de áudio.
        times = [start+(end-start)*i/len(tokens) for i in range(len(tokens)+1)]
        words = [dict(w=w,t0=times[i],t1=times[i+1]) for i,w in enumerate(tokens)]
        lines.append(dict(id=p['id'],text=p['texto'],t0=start,t1=end,words=words))
    dest.mkdir(parents=True,exist_ok=False)
    for f in ('story.js','arte.js','elenco.json'):
        shutil.copyfile(HERE/f,dest/f)
    shutil.copyfile(ROOT/'engines/shared/nz-motion.mjs',dest/'nz-motion.mjs')
    piece = dict(formats=['9:16'],title=plan['titulo'],fps=FPS,cutLead=0,music=False,crf=16)
    for name,obj in [('piece',piece), ('roteiro',plan), ('voice',dict(duration=frames/FPS,lines=lines,estimated=True))]:
        (dest/(name+'.json')).write_text(json.dumps(obj,ensure_ascii=False,allow_nan=False),encoding='utf8')
    print(f"{plan['titulo']} | {frames} quadros | {len(lines)} planos | guia sem voz")


if __name__ == '__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('plano',type=Path)
    ap.add_argument('destino',type=Path)
    ap.add_argument('--anterior',type=Path,action='append',default=[])
    a=ap.parse_args()
    prepare(read(a.plano),a.destino,[read(path) for path in a.anterior])
