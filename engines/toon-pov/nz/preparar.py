"""Compila a direção da Geo para o contrato piece/voice/story do Toon-POV NZ."""
import argparse
import hashlib
import json
import math
import runpy
import re
import shutil
from pathlib import Path

HERE = Path(__file__).resolve().parent
validate_orientation = runpy.run_path(str(HERE/'orientation.py'))['validate_orientation']
ROOT = HERE.parents[2]
FPS = 30
ORIENTATION_PROFILE = 'orientacao-neutra-nick-v1'
ORIENTATION_PIN = '3eb310432b840f3a3716adf428b6922c973c60a80bdaa487cdef452053ce2921'
CAPTION_ANCHOR_PIN = 'e6fa8e616e611e74c02b24a41c0d2e8c27bb8158c9a1eb982f460a8b0599b0b2'
CAMERA_MOTION_PIN = 'bea254ee63717fc8bb0e191ed839d092905233a3f0f2528f45f06fab57ed6ce6'
CAMERA_FOLLOW_PIN = '8015e79e8335e2e60ffd137cca3671c839cd2de70ba82a8dda6fc0d79e3ee106'
LONG_CALIBRATION_PROFILE = 'calibracao-tecnica-nick-60-v1'
LONG_CALIBRATION_PIN = '4a9a2a14c7349e93bac9fbdd35e9b9b3019748315f16bd91ec2090762c5f1150'


def orientation_authorized(plan, requested, caption_anchor_smoke=False, camera_motion_smoke=False, camera_follow_smoke=False, long_calibration_smoke=False):
    require(type(long_calibration_smoke) is bool and (not long_calibration_smoke or (camera_follow_smoke is True and camera_motion_smoke is True and caption_anchor_smoke is True and requested is True)), 'Calibração longa exige prova técnica autorizada')
    require(type(camera_follow_smoke) is bool and (not camera_follow_smoke or (camera_motion_smoke is True and caption_anchor_smoke is True and requested is True)), 'Câmera seguindo ator exige prova técnica autorizada')
    require(type(camera_motion_smoke) is bool and (not camera_motion_smoke or (caption_anchor_smoke is True and requested is True)), 'Câmera em movimento exige prova técnica autorizada')
    require(type(caption_anchor_smoke) is bool and (not caption_anchor_smoke or requested is True), 'Legenda ancorada exige prova técnica autorizada')
    # The producer's JSON never enables rear rendering. Only this exact neutral test plus a trusted CLI flag.
    if not requested:
        require(plan.get('perfil') not in (ORIENTATION_PROFILE,LONG_CALIBRATION_PROFILE), 'Perfil reservado para prova de orientação')
        return False
    require(requested is True, 'Prova de orientação exige autorização técnica explícita')
    canonical=json.dumps(plan,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
    require(hashlib.sha256(canonical).hexdigest()==(LONG_CALIBRATION_PIN if long_calibration_smoke else CAMERA_FOLLOW_PIN if camera_follow_smoke else CAMERA_MOTION_PIN if camera_motion_smoke else CAPTION_ANCHOR_PIN if caption_anchor_smoke else ORIENTATION_PIN) and plan.get('perfil')==(LONG_CALIBRATION_PROFILE if long_calibration_smoke else ORIENTATION_PROFILE),
            'Prova de orientação fora do pin aprovado')
    return True


def read(path):
    return json.loads(path.read_text(encoding='utf8'))


def require(ok, msg):
    if not ok:
        raise ValueError(msg)



RPG_CLASSES = ('guerreiro','mago','arqueiro','ladino','curandeiro','paladino','oculta')
RPG_ITEMS = ('chave','chave_roxa','pocao','mapa','simbolo','luneta','moeda')
RPG_FIELDS = {
    'ficha': ({'classes','selecionar'}, {'bloqueadas'}),
    'xp': ({'nivel','atual','ganho','meta'}, set()),
    'item': ({'item'}, {'quantidade'}),
    'inventario': ({'slots'}, {'selecionar'}),
    'custo': ({'item','recurso','valor'}, set()),
    'missao': ({'evento','titulo'}, {'atual','meta'}),
}


def validate_rpg_ui(ui, dur, tag):
    def ok(condition): require(condition, tag+' RPG UI inválida')
    def integer(v, lo, hi): return type(v) is int and lo <= v <= hi
    def number(v): return type(v) in (int,float) and math.isfinite(v)
    def item(v): return isinstance(v,str) and v in RPG_ITEMS
    def classes(v): return isinstance(v,list) and all(isinstance(x,str) and x in RPG_CLASSES for x in v)
    ok(isinstance(ui,dict) and isinstance(ui.get('tipo'),str) and ui['tipo'] in RPG_FIELDS)
    kind=ui['tipo']
    required,optional=RPG_FIELDS[kind]
    ok(required<=set(ui) and set(ui)<={'tipo','entrada','saida'}|required|optional)
    start,end=ui.get('entrada',0),ui.get('saida',dur)
    ok(number(start) and number(end) and 0<=start<end<=dur+1e-6 and end-start>=1.4)
    if kind=='ficha':
        cs,locked=ui['classes'],ui.get('bloqueadas',[])
        ok(classes(cs) and 2<=len(cs)<=4 and len(set(cs))==len(cs))
        ok(classes(locked) and set(locked)<=set(cs) and len(set(locked))==len(locked))
        ok('oculta' not in cs or 'oculta' in locked)
        ok(isinstance(ui['selecionar'],str) and ui['selecionar'] in cs)
        # Tempo mínimo por cartão, para seleção legível.
        ok(end-start>=max(2.4,.65*len(cs)))
    elif kind=='xp':
        level,current,gain,target=(ui[x] for x in ('nivel','atual','ganho','meta'))
        ok(integer(level,0,999) and integer(target,1,9999)
           and integer(current,0,target-1) and integer(gain,1,target)
           and (level<999 or current+gain<target))
    elif kind=='item':
        ok(item(ui['item']) and integer(ui.get('quantidade',1),1,99))
    elif kind=='inventario':
        slots=ui['slots']
        ok(isinstance(slots,list) and 1<=len(slots)<=4)
        for slot in slots:
            ok(slot is None or (isinstance(slot,dict) and 'item' in slot and set(slot)<={'item','quantidade'}
               and item(slot['item']) and integer(slot.get('quantidade',1),1,99)))
        if 'selecionar' in ui:
            sel=ui['selecionar']
            ok(integer(sel,0,len(slots)-1) and slots[sel] is not None)
    elif kind=='missao':
        ok(ui['evento'] in ('nova','etapa','area','concluida') and isinstance(ui['titulo'],str)
           and re.fullmatch(r'[A-Za-zÀ-ÿ0-9 !?.,’\-]{1,32}',ui['titulo']) and ui['titulo'].strip()==ui['titulo'] and bool(ui['titulo'].strip()))
        ok(('atual' in ui)==('meta' in ui))
        if 'meta' in ui:
            ok(integer(ui['meta'],1,99) and integer(ui['atual'],0,ui['meta']))
    else: # custo
        ok(item(ui['item']) and isinstance(ui['recurso'],str) and ui['recurso'] in ('nivel','xp','moeda')
           and integer(ui['valor'],1,9999))


def validate_caption_anchor(plan, p, allowed=False, motion_allowed=False, follow_allowed=False, long_allowed=False):
    if 'legenda_ancora' not in p:
        return
    tag=p['id']
    require(allowed is True and (plan.get('perfil')==ORIENTATION_PROFILE or (long_allowed is True and plan.get('perfil')==LONG_CALIBRATION_PROFILE)) and plan.get('tipo')=='prova',tag+' legenda ancorada aguarda QA')
    require(isinstance(p['legenda_ancora'],str) and p['legenda_ancora'] in ('inferior','superior'),tag+' âncora de legenda inválida')
    require(set(p)<={'id','frames','acao','fundo','look','camera','texto','destaque','atores','legenda_ancora'}
            and p['fundo']=='bosque' and p['acao'] not in ('sino_certo','selo_vibra'),tag+' camada não registrada para legenda')
    require(len(p['atores'])==1 and p['atores'][0]['id']=='nick'
            and set(p['atores'][0])<={'id','orientacao','x','pose','expr','atuacao','escala','olhar','turn','gaze','opcoes'}
            and 'orientacao' in p['atores'][0],tag+' elenco não registrado para legenda')
    cam=p['camera']
    if 'seguir' in cam:
        a=p['atores'][0];events=a.get('atuacao',[])
        require(follow_allowed is True and motion_allowed is True and cam['seguir'] is True and cam['plano']=='fs' and cam['forca']==0 and p['frames']==75
                and a.get('orientacao')=='costas-3-4-direita' and type(a.get('x')) in (int,float) and a.get('escala',1)==1
                and len(events)==1 and events[0]==[.1,'andar',a['x']+30,2],tag+' seguimento traseiro não registrado')
    require(set(cam)<={'plano','move','forca','fill','seguir'} and cam['plano'] in ('ws','ms','fs')
            and cam['move']=='in' and type(cam.get('forca')) in (int,float)
            and (cam['forca']==0 or (motion_allowed is True and cam['plano']=='ws' and cam['forca']==.08)),tag+' câmera não registrada para legenda')


def validate(plan, orientation_smoke=False, caption_anchor_smoke=False, camera_motion_smoke=False, camera_follow_smoke=False, long_calibration_smoke=False):
    rear_allowed=orientation_authorized(plan,orientation_smoke,caption_anchor_smoke,camera_motion_smoke,camera_follow_smoke,long_calibration_smoke)
    require(plan['tipo'] in ('prova','episodio') and plan['motor'] == 'toon-pov', 'Adaptador Toon-POV de prova ou episódio em revisão')
    shots = plan['planos']
    if plan.get('perfil') == 'acao-curta-portao':
        require(plan['tipo']=='prova' and len(shots)==4 and
                [p.get('alavanca') for p in shots]==['aproximar','hesitar','puxar','abrir'] and
                all(p.get('fundo')=='portal' and len(p.get('atores',[]))==1 and p['atores'][0].get('id')=='nick' for p in shots) and
                all(type(p.get('frames')) is int and 45<=p['frames']<=105 for p in shots) and
                240<=sum(p['frames'] for p in shots)<=360, 'Prova mecânica exige as quatro fases contínuas, 8–12s, sem episódio')
    elif long_calibration_smoke:
        require(plan['tipo']=='prova' and len(shots)==18 and [p['frames'] for p in shots]==[105]*15+[75]*3
                and all(len(p['atores'])==1 and p['atores'][0]['id']=='nick' and 'legenda_ancora' in p for p in shots)
                and {p['atores'][0]['orientacao'] for p in shots}=={'frente','3-4-direita','3-4-esquerda','perfil-direita','perfil-esquerda','costas','costas-3-4-esquerda','costas-3-4-direita'},
                'Calibração reservada exige 18 planos, oito vistas e 1800 quadros')
    elif rear_allowed:
        require(plan['tipo']=='prova' and [p['id'] for p in shots]==['frente_tres_quartos','perfil_direito','posterior_caminhada']
                and all(p['frames']==75 and len(p['atores'])==1 and p['atores'][0]['id']=='nick' and not p.get('alavanca') for p in shots),
                'Prova reservada de orientação: três planos técnicos de 75 quadros')
    else:
        require(not any('alavanca' in p for p in shots), 'Alavanca exige perfil de prova')
        require(len(shots) >= 6 and len({p['fundo'] for p in shots}) > 1, 'Variar planos e cenários')
    ids = set()
    cast = read(HERE/'elenco.json')
    for p in shots:
        tag = p['id']
        validate_caption_anchor(plan,p,caption_anchor_smoke,camera_motion_smoke,camera_follow_smoke,long_calibration_smoke)
        require(re.fullmatch('[a-z][a-z0-9_]{0,40}',tag) and tag not in ids and
                tag not in ('constructor', 'prototype'), 'ID de plano inválido')
        ids.add(tag)
        require(type(p['frames']) is int and p['frames'] > 0, tag+' duração')
        dur = p['frames']/FPS
        require(p['acao'].strip() and p['fundo'] in ('telhados','torre','baia','olho','nuvens','galeria','selo','ponte','mercado','bosque','portal'), tag+' cenário ou ação')
        words = p['texto'].split()
        require(2 <= len(words) <= 5 and 0 <= p['destaque'] < len(words), tag+' legenda')
        require(p['camera']['plano'] in ('fs','ms','cu','mcu','ws','xcu') and
                p['camera']['move'] in ('in','out','left','right'), tag+' câmera')
        if 'fill' in p['camera']:
            require(type(p['camera']['fill']) in (int,float) and .10 <= p['camera']['fill'] <= .75, tag+' câmera fill')
        if 'hud' in p:
            hud=p['hud']
            require(isinstance(hud,list) and 1 <= len(hud) <= 3 and all(isinstance(w,str) and 0 < len(w) <= 10 for w in hud),tag+' HUD')
        if 'rpg_ui' in p:
            require('escolha' not in p, tag+' RPG UI não concorre com voto final')
            validate_rpg_ui(p['rpg_ui'],dur,tag)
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
            validate_orientation(a,p,rear_allowed)
            require(a['id'] in cast and a.get('objeto') in (None,'chave','luneta','chave_roxa','pocao','mapa','simbolo'),tag+' ficha/objeto')
            for at,key,v,*opt in a['atuacao']:
                require(key in ('rosto','pose','virar','cabeca','olhar','postura','andar','correr'),tag+' movimento')
                require(0 <= at < dur and (not opt or 0 < opt[0] <= dur-at+1e-6),tag+' gesto fora de tempo')
    frames=sum(p['frames'] for p in shots)
    minimum, maximum = (1800, 1800) if long_calibration_smoke else (1, 900) if plan['tipo'] == 'prova' else (1800, 3600)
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


def prepare(plan, dest, previous=(), orientation_smoke=False, caption_anchor_smoke=False, camera_motion_smoke=False, camera_follow_smoke=False, long_calibration_smoke=False):
    frames = validate(plan,orientation_smoke,caption_anchor_smoke,camera_motion_smoke,camera_follow_smoke,long_calibration_smoke)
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
    for f in ('story.js','arte.js','elenco.json','direction.mjs','rpg-ui.mjs','lever.mjs','orientation.mjs'):
        shutil.copyfile(HERE/f,dest/f)
    shutil.copyfile(ROOT/'engines/shared/nz-motion.mjs',dest/'nz-motion.mjs')
    (dest/'orientation-policy.mjs').write_text('export const ALLOW_REAR = '+('true' if orientation_smoke else 'false')+';\n',encoding='utf8')
    if caption_anchor_smoke:
        with (dest/'orientation-policy.mjs').open('a',encoding='utf8') as out:
            out.write('export const ALLOW_CAPTION_ANCHOR = true;\n')
    if camera_motion_smoke:
        with (dest/'orientation-policy.mjs').open('a',encoding='utf8') as out:
            out.write('export const ALLOW_CAMERA_MOTION = true;\n')
    if camera_follow_smoke:
        with (dest/'orientation-policy.mjs').open('a',encoding='utf8') as out:
            out.write('export const ALLOW_CAMERA_FOLLOW = true;\n')
    if long_calibration_smoke:
        with (dest/'orientation-policy.mjs').open('a',encoding='utf8') as out:
            out.write('export const ALLOW_LONG_CALIBRATION = true;\n')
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
    ap.add_argument('--orientation-smoke',action='store_true',help='Prova neutra pinada; nunca usar no inbox da Geo')
    ap.add_argument('--caption-anchor-smoke',action='store_true',help='Prova neutra pinada de legenda; nunca usar no inbox da Geo')
    ap.add_argument('--camera-motion-smoke',action='store_true',help='Prova neutra pinada de movimento de câmera; nunca usar no inbox da Geo')
    ap.add_argument('--camera-follow-smoke',action='store_true',help='Prova neutra pinada de câmera seguindo passo; nunca usar no inbox da Geo')
    ap.add_argument('--long-calibration-smoke',action='store_true',help='Prova técnica neutra pinada de 60s; nunca usar no inbox da Geo')
    a=ap.parse_args()
    previous = historico(a.plano) if a.historico_publico else []
    prepare(read(a.plano),a.destino,previous+[read(path) for path in a.anterior],orientation_smoke=a.orientation_smoke,caption_anchor_smoke=a.caption_anchor_smoke,camera_motion_smoke=a.camera_motion_smoke,camera_follow_smoke=a.camera_follow_smoke,long_calibration_smoke=a.long_calibration_smoke)
