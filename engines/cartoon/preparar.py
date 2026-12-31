"""Cartoon-3D: avaliação única da composição histórica NZ, sem código Geo."""
from __future__ import annotations
import argparse,hashlib,json,re,shutil,subprocess
from pathlib import Path
from urllib.parse import urlsplit

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
SOURCE=ROOT/'2026-12-30/17h-dormem-impossivel/piece'
PIN='63b9d9f9f1d3b43b1cd6a882bb12efff76cc15ee'
BASE='dd48768501a3291a2df63b06664b6dc8a2914140'
MOTOR='cartoon-3d-short'
REMO_VERSION='4.0.290'
REMO_LICENSE_SHA='8b9c0cfdd4f9b3082fc506b4ba05a1e54f78c3fb439c40f995fa15e0d3370cdf'
SKILL_LICENSE_SHA='0c88b6c1afe23ba94a2326eb289868fa4bb24edfd6994ad0c6bb7f2f2ed517e2'
LOCK_SHA='37a821327f28a2dcfcbafa8b954d40fb75aa18a705a307db89fef3a6c6825aa1'
FPS=30; SOURCE_FRAMES=1073; WIDTH=540; HEIGHT=960
SLUG=re.compile(r'[a-z][a-z0-9_-]{0,45}',re.ASCII)
SOURCE_HASHES={
 'package.json':'63012086a428c0d9766d91247555f5d533524e1845caa298ba8f1b5c218e66a1',
 'remotion.config.ts':'aee83719ade43e6d9a8856281e613be7792cd772d4d0c58f1b351464c62b1b2f',
 'tsconfig.json':'b4b5c4a51e2ed26fcd7a5442d3350219cfc1bc4287e9e1e1bb2812fd0611804f',
 'scripts/render.mjs':'78ba7fb26d4722fe5397a8a90a6657aae7fe9a3bd06af46e4bd1a6ea01032b61',
 'src/Root.tsx':'e0721dd9b9d28b952f67b30cb228460f85b62a7069a17bb3027f4f00e256e802',
 'src/Scene.tsx':'dfaffdda50ab51d7916e7d7f495785d4c99b05b945f520daacc225e9da133762',
 'src/index.ts':'32185b5fe29233ed658013191cf02a1ba3181fe15dd4c43848136a344887ff0f',
 'src/story.ts':'0943a242c914e89da27fa3daa79798ed2d0d56f75c07b53275583c92cedb60b8',
 'src/timings.json':'7f0066415d4b5b3df03a2494fa3b1304f00d3151cf4b9476eb10b56256934773',
}
EVAL_REQUEST={'schema':1,'id':'geo-cartoon-dormem-avaliacao-01','motor':MOTOR,'peca':'dormem-regressao','modo':'prova'}
EVAL_PLAN={'schema':1,'motor':MOTOR,'tipo':'prova','perfil':'dormem-impossivel','janela':[0,30],'escala':0.5,'licenca':'avaliacao'}


def require(ok,msg):
 if not ok:raise ValueError(msg)

def sha256(path):
 return hashlib.sha256(Path(path).read_bytes()).hexdigest()

def _pairs(entries):
 out={}
 for k,v in entries:
  require(k not in out,'Campo JSON duplicado')
  out[k]=v
 return out

def _constant(_):raise ValueError('Número JSON não finito')

def load_json(path,max_bytes=16384):
 p=Path(path)
 require(p.is_file() and not p.is_symlink() and p.stat().st_size<=max_bytes,'JSON regular com tamanho limitado')
 return json.loads(p.read_text(encoding='utf-8'),object_pairs_hook=_pairs,parse_constant=_constant)

def validate_request(r):
 require(isinstance(r,dict) and set(r)=={'schema','id','motor','peca','modo'},'Schema do pedido inválido')
 require(type(r['schema']) is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova','Motor/modo inválido')
 require(all(isinstance(r[k],str) and SLUG.fullmatch(r[k]) for k in ('id','peca')),'ID/peça inválido')
 return r

def validate(p):
 require(isinstance(p,dict) and set(p)=={'schema','motor','tipo','perfil','janela','escala','licenca'},'Campos da peça inválidos')
 require(type(p['schema']) is int and p['schema']==1 and p['motor']==MOTOR and p['tipo']=='prova' and p['perfil']=='dormem-impossivel','Perfil histórico de prova obrigatório')
 require(type(p['escala']) in (float,int) and p['escala']==.5 and p['licenca']=='avaliacao','Só meia escala e avaliação não comercial')
 j=p['janela']
 require(isinstance(j,list) and len(j)==2 and all(type(k) is int and 0<=k<=SOURCE_FRAMES for k in j),'Janela de quadros inválida')
 require(15<=j[1]-j[0]<=60,'15–60 quadros (0,5–2s), fim exclusivo')
 return p

def validate_evaluation(r,p):
 # Até confirmar a elegibilidade real do estúdio, o workflow só permite
 # o diagnóstico exato, não uma automação de produção nem fila aberta.
 validate_request(r);validate(p)
 require(r==EVAL_REQUEST and p==EVAL_PLAN,'Avaliação limitada ao pedido inicial; nova avaliação exige revisão de licença')

def validate_lock(lock,package):
 require(isinstance(lock,dict) and lock.get('lockfileVersion')==3 and isinstance(lock.get('packages'),dict),'Lockfile v3 esperado')
 packs=lock['packages'];root=packs.get('',{})
 require(root.get('name')==package.get('name') and root.get('version')==package.get('version'),'Raiz npm divergente')
 for k in ('dependencies','devDependencies'):
  require(root.get(k)==package.get(k),'Versões diretas divergentes')
  for dep,ver in package[k].items():
   require(packs.get('node_modules/'+dep,{}).get('version')==ver,'Dependência direta não fixada')
 for key,v in packs.items():
  if not key:continue
  require(key.startswith('node_modules/') and isinstance(v,dict) and isinstance(v.get('resolved'),str),'Pacote fora do lockfile esperado')
  url=urlsplit(v['resolved'])
  require(url.scheme=='https' and url.netloc=='registry.npmjs.org' and not url.query and not url.fragment,'Dependência externa ao registry público')
  require(isinstance(v.get('integrity'),str) and re.fullmatch(r'sha(?:512|1)-[A-Za-z0-9+/=]+',v['integrity']),'Integridade npm ausente')

def adapt_renderer(src):
 def change(old,new):
  nonlocal src
  require(src.count(old)==1,'Render histórico divergente')
  src=src.replace(old,new)
 change('const chromiumOptions = { gl, enableMultiProcessOnLinux: true };',
        'const chromiumOptions = { gl, enableMultiProcessOnLinux: true };\nconst browserExecutable = process.env.NZ_CARTOON_CHROMIUM;\nif (!browserExecutable || !fs.existsSync(browserExecutable)) throw Error("Chromium local obrigatório");')
 change('id: "NzDormemImpossivel", chromiumOptions, timeoutInMilliseconds:',
        'id: "NzDormemImpossivel", chromiumOptions, browserExecutable, timeoutInMilliseconds:')
 change('outputLocation: out, chromiumOptions, concurrency,',
        'outputLocation: out, chromiumOptions, browserExecutable, concurrency, muted: true, colorSpace: "bt709",')
 return src

def read_inputs(request):
 r=validate_request(load_json(request));piece=HERE/(r['peca']+'.json')
 require(piece.resolve().parent==HERE,'Peça fora do diretório autorizado')
 p=validate(load_json(piece));validate_evaluation(r,p)
 return r,p,piece

def prepare(request,skill,dest):
 request,skill,dest=map(Path,(request,skill,dest))
 r,p,piece=read_inputs(request)
 require(not dest.exists(),'Destino deve ser novo')
 head=subprocess.check_output(['git','-C',str(skill),'rev-parse','HEAD'],text=True).strip()
 require(head==PIN,'PIN da referência divergente')
 require(not subprocess.check_output(['git','-C',str(skill),'status','--porcelain','--untracked-files=no'],text=True).strip(),'Referência alterada')
 require(sha256(skill/'skills/cartoon-3d-short/LICENSE')==SKILL_LICENSE_SHA,'Licença MIT da referência divergente')
 package=load_json(SOURCE/'package.json')
 lock=HERE/'package-lock.json'
 require(sha256(lock)==LOCK_SHA,'Lockfile da avaliação divergente')
 validate_lock(load_json(lock,max_bytes=256*1024),package)
 # Cópia fechada, sem voz, assets, outros arquivos ou projetos do tema.
 for f,h in SOURCE_HASHES.items():
  path=SOURCE/f
  require(not path.is_symlink() and path.resolve().is_relative_to(SOURCE.resolve()) and sha256(path)==h,'Fonte visual histórica divergente: '+f)
 dest.mkdir(parents=True)
 for f in SOURCE_HASHES:
  out=dest/f;out.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(SOURCE/f,out)
 shutil.copyfile(lock,dest/'package-lock.json')
 target=dest/'scripts/render.mjs';target.write_text(adapt_renderer(target.read_text(encoding='utf-8')),encoding='utf-8')
 subprocess.run(['node','--check',str(target)],check=True)
 return {'schema':1,'id':r['id'],'motor':MOTOR,'modo':'prova','tipo_prova':'avaliacao_regressao',
         'peca':r['peca'],'perfil':p['perfil'],'pin_referencia':PIN,'base_fonte_nz':BASE,
         'request_sha256':sha256(request),'peca_sha256':sha256(piece),'lock_sha256':LOCK_SHA,
         'renderer_base_sha256':SOURCE_HASHES['scripts/render.mjs'],'renderer_adaptado_sha256':sha256(target),
         'remotion':REMO_VERSION,'skill_license_sha256':SKILL_LICENSE_SHA,
         'licenca':'AVALIACAO_NAO_COMERCIAL','elegibilidade_rotina':'NAO_CONFIRMADA',
         'janela':p['janela'],'quadros':p['janela'][1]-p['janela'][0],'fps':FPS,
         'composicao_base':[1080,1920],'resolucao_prova':[WIDTH,HEIGHT],'escala':.5,
         'audio':False,'originalidade':False,'qa_artistico':'PENDENTE','publicacao':False}

if __name__=='__main__':
 a=argparse.ArgumentParser(description=__doc__);a.add_argument('request',type=Path)
 a.add_argument('skill',type=Path);a.add_argument('dest',type=Path);p=a.parse_args()
 print(json.dumps(prepare(p.request,p.skill,p.dest),ensure_ascii=False))
