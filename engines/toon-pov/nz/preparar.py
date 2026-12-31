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
    require(plan['tipo'] in ('prova','episodio') and plan['motor'] == 'toon-pov', 'Adaptador Toon-POV de prova ou episódio em revisão')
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
        require(p['acao'].strip() and p['fundo'] in ('telhados','torre','baia','olho','nuvens','galeria','selo','ponte'), tag+' cenário ou ação')
        words = p['texto'].split()
        require(2 <= len(words) <= 5 and 0 <= p['destaque'] < len(words), tag+' legenda')
        require(p['camera']['plano'] in ('fs','ms','cu','mcu','ws','xcu') and
                p['camera']['move'] in ('in','out','left','right'), tag+' câmera')
        if 'fill' in p['camera']:
            require(type(p['camera']['fill']) in (int,float) and .10 <= p['camera']['fill'] <= .75, tag+' câmera fill')
        if 'hud' in p:
            hud=p['hud']
            require(isinstance(hud,list) and 1 <= len(hud) <= 3 and all(isinstance(w,str) and 0 < len(w) <= 10 for w in hud),tag+' HUD')
        if 'queda' in p:
            require(type(p['queda']) in (int,float) and 0 < p['queda'] <= 180 and len(p['atores'])==1,tag+' queda')
        if 'objeto_cena' in p:
            obj = p['objeto_cena']
            require(isinstance(obj,dict) and set(obj)=={'nome','x','y','escala'} and obj['nome'] in ('sino','chave','luneta')
                    and all(type(obj[k]) in (int,float) for k in ('x','y','escala'))
                    and -200 <= obj['x'] <= 200 and -320 <= obj['y'] <= 0 and .3 <= obj['escala'] <= 2,tag+' objeto de cena')
        actors = [a['id'] for a in p['atores']]
        require((actors or 'caixa' in p['camera']) and len(set(actors)) == len(actors), tag+' elenco')
        if 'escolha' in p:
            require(p is shots[-1] and p['escolha']==['USAR','GUARDAR'] and not p.get('nivel')
                    and (not p.get('fala') or (plan['tipo']=='episodio' and type(p.get('escolha_entrada')) in (int,float)
                         and p['boca'][-1][1] <= p['escolha_entrada'] <= dur-1.1)),
                    tag+' voto somente no fim, após a fala, sem placa concorrente')
        if p.get('fala'):
            require(p['fala'] in actors and p.get('boca'),tag+' sem intérprete/tempos')
            last = 0
            for start,end in p['boca']:
                require(last <= start < end <= dur, tag+' boca fora do plano')
                last = end
        for a in p['atores']:
            require(a['id'] in cast and a.get('objeto') in (None,'chave','luneta','chave_roxa','pocao','mapa','simbolo'),tag+' ficha/objeto')
            for at,key,v,*opt in a['atuacao']:
                require(key in ('rosto','pose','virar','cabeca','olhar','postura','andar','correr'),tag+' movimento')
                require(0 <= at < dur and (not opt or 0 < opt[0] <= dur-at+1e-6),tag+' gesto fora de tempo')
    frames=sum(p['frames'] for p in shots)
    minimum, maximum = (1, 900) if plan['tipo'] == 'prova' else (1800, 3600)
    require(minimum <= frames <= maximum, 'Duração fora do limite de prova (até 30s) ou episódio (60–120s)')
    return frames


def historico(current):
    """Todas as peças declarativas irmãs, exceto a própria e arquivos de apoio."""
    out = []
    for path in sorted(current.parent.glob('*.json')):
        if path == current or path.name == 'elenco.json' or path.name.endswith('-areas.json'):
            continue
        data = read(path)
        if isinstance(data,dict) and data.get('motor') == 'toon-pov' and 'planos' in data:
            out.append(data)
    return out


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
    for f in ('story.js','arte.js','elenco.json','direction.mjs'):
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
    ap.add_argument('--historico-publico',action='store_true')
    a=ap.parse_args()
    previous = historico(a.plano) if a.historico_publico else []
    prepare(read(a.plano),a.destino,previous+[read(path) for path in a.anterior])
