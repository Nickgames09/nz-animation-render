"""Ingestão declarativa. Só preparar arquivos após autenticação do e-mail fora deste script.
Não envia, não comita e não executa código do remetente.
"""
import argparse,hashlib,json,math,re,runpy
from pathlib import Path
from nz_geo_request import KEYS,SLUG
ROOT=Path(__file__).resolve().parents[1]
STAGE=ROOT/'engines/toon-pov/nz'
SHOT={'acao','atores','boca','camera','destaque','efeito','escolha','escolha_entrada','esquecer','fala','frames','fundo','hud','id','look','nivel','queda','relogio','ritmo','texto','tremor','entrada','saida','objeto_cena','rpg_ui'}
ACTOR={'angulo','atuacao','escala','expr','id','objeto','opcoes','pose','reduzir','turn','x','gaze'}
CAMERA={'caixa','detalhe','forca','move','plano','seguir','voo','fill'}
OPTS={'dx','dy','hand','w','y','x','ha','fore','bend','swirl','fwd','top','side'}
FORBIDDEN=re.compile(r'https?://|data:|file://|\.\./|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|(?:ghp_|sk-)[A-Za-z0-9_-]{12,}',re.I)
def unique(pairs):
    out={}
    for k,v in pairs:
        if k in out:raise ValueError('Chave JSON duplicada: '+k)
        out[k]=v
    return out
def const(x):raise ValueError('Número JSON não finito')
def inspect(x,depth=0):
    if depth>12:raise ValueError('JSON aninhado demais')
    if isinstance(x,str):
        if len(x)>400 or FORBIDDEN.search(x) or any(ord(c)<32 and c not in '\n\t' for c in x):
            raise ValueError('O pedido inclui link, caminho, dado pessoal, segredo aparente ou texto excessivo')
    elif isinstance(x,list):
        if len(x)>400:raise ValueError('Lista excessiva')
        for q in x:inspect(q,depth+1)
    elif isinstance(x,dict):
        for k,v in x.items():
            if not isinstance(k,str) or len(k)>48 or k in ('__proto__','prototype','constructor'):
                raise ValueError('Chave não permitida')
            inspect(v,depth+1)
    elif type(x) in (float,int):
        if abs(x)>100000 or not math.isfinite(x):raise ValueError('Número inválido no pedido')
def keys(x,allowed,what):
    if not isinstance(x,dict) or set(x)-allowed:raise ValueError(what+' contém campos fora do contrato')
def decode_envelope(data):
    if len(data)>272*1024:raise ValueError('Pedido maior que 272 KiB')
    try:x=json.loads(data,object_pairs_hook=unique,parse_constant=const)
    except (UnicodeError,json.JSONDecodeError,RecursionError) as e:raise ValueError('JSON inválido') from e
    if not isinstance(x,dict) or set(x)!={'schema','destino','pedido','peca'} or type(x['schema']) is not int or x['schema']!=1 or x['destino']!='github-public-review':
        raise ValueError('Envie envelope schema 1 com destino explícito github-public-review; material privado não entra aqui')
    inspect(x)
    r,p=x['pedido'],x['peca']
    if not isinstance(r,dict) or set(r)!=KEYS or type(r['schema']) is not int or r['schema']!=1 or r['motor']!='toon-pov' or r['modo'] not in ('prova','episodio'):
        raise ValueError('Fila Toon-POV aceita só prova/episodio schema 1')
    if any(not isinstance(r[k],str) or not SLUG.fullmatch(r[k]) for k in ('id','peca')) or r['peca']=='ambas':
        raise ValueError('Slug do pedido ou peça inválido')
    if not isinstance(p,dict) or set(p)!={'motor','tipo','titulo','tema','planos'} or (p['motor'],p['tipo'])!=(r['motor'],r['modo']):
        raise ValueError('Peça declarativa fora do contrato')
    if not isinstance(p['planos'],list) or not 6<=len(p['planos'])<=60:raise ValueError('Quantidade inválida de planos')
    for s in p['planos']:
        keys(s,SHOT,'Plano');keys(s.get('camera'),CAMERA,'Câmera')
        if not isinstance(s.get('atores'),list) or len(s['atores'])>5:raise ValueError('Elenco inválido')
        for a in s['atores']:
            keys(a,ACTOR,'Ator')
            if 'opcoes' in a:keys(a['opcoes'],OPTS,'Opções')
            if not isinstance(a.get('atuacao'),list):raise ValueError('Atuação inválida')
            for e in a['atuacao']:
                if not isinstance(e,list) or not 3<=len(e)<=5:raise ValueError('Gesto inválido')
                if len(e)==5:keys(e[4],OPTS,'Opções de gesto')
    return x
def stage_mail(source,dest,root=ROOT):
    root=Path(root).resolve()
    x=decode_envelope(Path(source).read_bytes());q,p=x['pedido'],x['peca']
    stage_path=root/'engines/toon-pov/nz'
    if (stage_path/(q['peca']+'.json')).exists():raise ValueError('Slug já usado; não sobrescrever peça')
    for name in ('request.json','check.json'):
        current=root/'geo/queue'/name
        if current.is_file() and json.loads(current.read_text()).get('id')==q['id']:raise ValueError('Pedido já processado; não disparar de novo')
    stage=runpy.run_path(str(stage_path/'preparar.py'))
    try:
        frames=stage['validate'](p);stage['compare'](p,stage['historico'](stage_path/(q['peca']+'.json')))
    except (KeyError,TypeError,IndexError,AttributeError) as e:raise ValueError('Peça incompleta ou inválida') from e
    dest=Path(dest).resolve()
    if dest.is_relative_to(root):raise ValueError('Preparar fora do checkout antes de decidir o commit')
    encoded=(json.dumps(p,ensure_ascii=False,indent=2,allow_nan=False)+'\n').encode()
    if len(encoded)>256*1024:raise ValueError('Peça excede 256 KiB após normalização')
    dest.mkdir(parents=True,exist_ok=False)
    plan=dest/(q['peca']+'.json');plan.write_bytes(encoded)
    (dest/'request.json').write_text(json.dumps(q,ensure_ascii=False,indent=2)+'\n')
    return {'id':q['id'],'peca':q['peca'],'frames':frames,'fps':30,'sha256_peca':hashlib.sha256(encoded).hexdigest(),'publicacao':False,'pronto_para_revisao':True}
if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('envelope',type=Path);ap.add_argument('saida',type=Path);a=ap.parse_args()
    try: print(json.dumps(stage_mail(a.envelope,a.saida),ensure_ascii=False))
    except (OSError,ValueError) as e:ap.error(str(e))
