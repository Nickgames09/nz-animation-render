"""Contrato fechado para provas do motor original reel-corpo-por-dentro.

Não recebe tema.js, roteiro livre, voz, código nem arquivo externo.
Perfis fixados e revisados da NZ; somente janelas diagnósticas, sem histórias livres.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
from pathlib import Path
import re
import subprocess

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
PIN = '02c6325cbee8c7df178236d42eb2fa599a69aa57'
MOTOR = 'corpo-por-dentro'
PROFILE = 'farpa'
FPS = 60
NATIVE_W, NATIVE_H = 270,480
SOURCE_FRAMES = 1740
MAX_FRAMES = 360
MIN_FRAMES = 60
SLUG = re.compile(r'[a-z][a-z0-9_-]{0,45}', flags=re.ASCII)
CAMERA_KEYS = (124,150,175,215,262,330,380,500,570,720,800,960,1080,1250,1310,1440,1540)
LABELS = ('FARPA ENTROU','NERVO ACORDOU','ÁREA ISOLADA','DEFESA CHEGA',
          'PELE SELANDO','CASCA PROTETORA','NEUTRÓFILOS','MACRÓFAGOS',
          'PELE FECHANDO','QUASE SUMIU')
PROFILES = {
    'farpa': {'source':'nz-corpo-farpa/tema.js','frames':SOURCE_FRAMES,'camera':CAMERA_KEYS,'labels':LABELS},
    'soluco': {'source':'engines/corpo/perfis/soluco/tema.js','frames':2040,
               'camera':(124,220,460,730,960,1210,1500,1770,1980),
               'labels':('SOLUÇO','DIAFRAGMA','GLOTE FECHOU','NERVO IRRITADO',
                         'GATILHO GÁS','PODE AJUDAR','NÃO É O ESTÔMAGO','SOLUÇA OU SEGURA')},
}



def require(ok, message):
    if not ok:
        raise ValueError(message)


def _pairs(items):
    out={}
    for k,v in items:
        require(k not in out,'Campo JSON duplicado')
        out[k]=v
    return out


def _constant(value):
    raise ValueError('Número JSON não finito')


def load_json(path):
    path=Path(path)
    require(path.is_file() and not path.is_symlink(),'JSON regular obrigatório')
    require(path.stat().st_size<=16384,'JSON excedeu 16 KiB')
    return json.loads(path.read_text(encoding='utf-8'),object_pairs_hook=_pairs,parse_constant=_constant)


def integer(x,lo,hi):
    return type(x) is int and lo<=x<=hi


def finite(x,lo,hi):
    return type(x) in (int,float) and lo<=x<=hi and math.isfinite(x)


def validate_request(r):
    require(isinstance(r,dict) and set(r)=={'schema','id','motor','peca','modo'},'Schema do pedido inválido')
    require(type(r['schema']) is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova','Motor/modo inválido')
    require(all(isinstance(r[k],str) and SLUG.fullmatch(r[k]) for k in ('id','peca')),'ID/peça inválidos')
    return r


def validate(p):
    required={'schema','motor','tipo','perfil','janela'}
    require(isinstance(p,dict) and required<=set(p) and set(p)<=required|{'camera','rotulos'},'Campos da peça inválidos')
    require(type(p['schema']) is int and p['schema']==1 and p['motor']==MOTOR and p['tipo']=='prova' and isinstance(p['perfil'],str) and p['perfil'] in PROFILES,'Perfil diagnóstico não autorizado')
    profile=PROFILES[p['perfil']]
    j=p['janela']
    require(isinstance(j,list) and len(j)==2 and all(integer(x,0,profile['frames']) for x in j),'Janela de quadros inválida')
    a,b=j
    require(MIN_FRAMES<=b-a<=MAX_FRAMES,'Janela deve conter 60–360 quadros, fim exclusivo')
    if 'camera' in p:
        c=p['camera']
        require(isinstance(c,list) and 1<=len(c)<=8,'Câmera: 1–8 chaves')
        previous=-1
        for k in c:
            require(isinstance(k,list) and len(k)==4,'Chave de câmera [quadro,zoom,x,y]')
            q,z,x,y=k
            require(integer(q,a,b-1) and q in profile['camera'] and q>previous,'Quadro de câmera fora das chaves autorizadas ou ordem inválida')
            require(finite(z,1.0,1.95) and finite(x,110,160) and finite(y,175,280),'Câmera fora do enquadramento autorizado')
            previous=q
    if 'rotulos' in p:
        labels=p['rotulos']
        require(isinstance(labels,list) and 1<=len(labels)<=len(profile['labels']),'Rótulos inválidos')
        require(all(isinstance(x,str) and x in profile['labels'] for x in labels),'Só rótulos originais do perfil')
        require(len(set(labels))==len(labels),'Rótulo repetido')
    return p


def canonical(p):
    return json.dumps(p,ensure_ascii=True,allow_nan=False,separators=(',',':'))


def compile_theme(source,p):
    """Acrescenta código fixo do adaptador e apenas dados já validados."""
    validate(p)
    lines=[source.rstrip(),'\n// Ponte NZ declarativa: nenhuma função recebida da Geo.']
    if 'camera' in p:
        lines += ['{ const CANDIDATA_NZ = '+canonical(p['camera'])+';',
                  '  if (CANDIDATA_NZ.some(k => !TEMA.camera.some(o => o[0] === k[0]))) throw Error("Chave fora do tema existente");',
                  '  const POR_QUADRO_NZ = new Map(CANDIDATA_NZ.map(k => [k[0], k]));',
                  '  TEMA.camera = TEMA.camera.map(k => POR_QUADRO_NZ.get(k[0]) || k); }']
    if 'rotulos' in p:
        # JSON ASCII seguro; somente valores permitidos, nunca JS fornecido.
        lines += ['{ const ROTULOS_NZ = new Set('+canonical(p['rotulos'])+');',
                  '  if ([...ROTULOS_NZ].some(s => !TEMA.rotulos.some(r => r.s === s))) throw Error("Rótulo fora do tema existente");',
                  '  TEMA.rotulos = TEMA.rotulos.filter(r => ROTULOS_NZ.has(r.s)); }']
    return '\n'.join(lines)+'\n'


def sha256(path):
    h=hashlib.sha256()
    with Path(path).open('rb') as stream:
        for chunk in iter(lambda:stream.read(1024*1024),b''):
            h.update(chunk)
    return h.hexdigest()


def read_inputs(request_path):
    request_path=Path(request_path)
    r=validate_request(load_json(request_path))
    candidate=HERE/(r['peca']+'.json')
    require(candidate.resolve().parent==HERE,'Peça fora do diretório permitido')
    p=validate(load_json(candidate))
    return r,p,candidate


def prepare(request_path, engine, dest):
    """Clona o projeto existente localmente com o novo.py pinado e tema original."""
    request_path,engine,dest=map(Path,(request_path,engine,dest))
    r,p,candidate=read_inputs(request_path)
    require(not dest.exists(),'Destino deve ser novo')
    head=subprocess.check_output(['git','-C',str(engine),'rev-parse','HEAD'],text=True).strip()
    require(head==PIN,'PIN do motor divergente')
    require(not subprocess.check_output(['git','-C',str(engine),'status','--porcelain','--untracked-files=no'],text=True).strip(),'Motor pinado alterado')
    subprocess.run(['python3',str(engine/'scripts/novo.py'),str(dest),'--modelo','corte-de-papel'],check=True)
    profile=PROFILES[p['perfil']]
    source=ROOT/profile['source']
    (dest/'hf/src/tema.js').write_text(compile_theme(source.read_text(encoding='utf-8'),p),encoding='utf-8')
    cp=dest/'hf/src/config.json'
    config=load_json(cp)
    require(config['fps']==FPS and config['dur']*FPS==SOURCE_FRAMES,'Config base original divergente')
    if profile['frames']!=SOURCE_FRAMES:
        require(profile['frames']%FPS==0,'Duração do perfil não integral')
        config['dur']=profile['frames']//FPS;cp.write_text(json.dumps(config,ensure_ascii=False),encoding='utf8')
    subprocess.run(['node','--check',str(dest/'hf/src/tema.js')],check=True)
    data={
      'schema':1,'id':r['id'],'motor':MOTOR,'modo':'prova','perfil':p['perfil'],
      'tipo_prova':'regressao_diagnostico','peca':r['peca'],'engine_pin':PIN,
      'request_sha256':sha256(request_path),'peca_sha256':sha256(candidate),
      'tema_base_sha256':sha256(source),'tema_compilado_sha256':sha256(dest/'hf/src/tema.js'),
      'janela':p['janela'],'quadros':p['janela'][1]-p['janela'][0],'fps':FPS,
      'grade_nativa':[NATIVE_W,NATIVE_H],'audio':False,'originalidade':False,
      'qa_artistico':'PENDENTE','publicacao':False
    }
    return data


if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('request',type=Path)
    ap.add_argument('engine',type=Path)
    ap.add_argument('project',type=Path)
    args=ap.parse_args()
    print(json.dumps(prepare(args.request,args.engine,args.project),ensure_ascii=False))
