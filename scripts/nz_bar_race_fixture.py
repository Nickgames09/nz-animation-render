"""Experimental code-only Bar Race adapter: preparation, never publication/render."""
import argparse, hashlib,json,re,sys,subprocess,tempfile,zipfile,shutil
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
PIN='abb8f8b0849714fe220bf7a8c49b4e00b6e96079'
SOURCE_SHA='83a4516848d20e8874b473993f83f5cf0364b97506faf788d13e5aa7efd9de6e'
LOCK={
  "LICENSE": "a7764df1f7d4e22ce497624051b3ab9f9b6defc166291052d10b3d41cfee4c79",
  "template/index.html": "30cf2d3b5296e4b50f625f50b415def3bedf83381b5dede7e386040a29614b70",
  "kit/story-kit.js": "c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71",
  "kit/word-captions.js": "c335fd6175b3236d1d0129b56a8f9c88aaf7df2b3de37cbdfb71140ae4e05bec",
  "kit/pixel-font.js": "c99b85e8fcd6e001b01c8a22a8d79c33778536956c619cbfb37986b293010eea",
  "scripts/render-video.mjs": "81627e26eff9e7ef520e697972cebd5eddaf25e323ac15edadbd15b9ea7cf428",
  "scripts/lib/chrome.mjs": "1a991aa33fe04c5dd834ea37033482755e1e1cb42b648a85009799e8c52eb5be",
  "scripts/lib/encode.mjs": "ec4b46cf30b5178ac518113e18259dce541cef704bcad6ed03fbb7bf56ce5c33",
  "scripts/lib/sfx.mjs": "58c73101537cb130483105c2218c42501cc5554cce03325e357f68237a8656bf",
  "styles/data-and-charts/bar-race/SKILL.md": "234ff60dd55bc36d638e894b62acadcd168c52d7bd463c959d14b79c5a57472c",
  "styles/data-and-charts/bar-race/story.js": "1a6f61ebe6cf604267a55754c7d9d76ec86d208de0584955876048b33c9674c3"
}
MOTOR='reel-skills-bar-race'
SLUG=re.compile(r'[a-z][a-z0-9_-]{0,45}\Z')
SHA=re.compile(r'[0-9a-f]{64}\Z')
LABELS={'manga':['MANGA','#ff8a2a'],'ceu':['CÉU','#38b6e8'],'lilas':['LILÁS','#7a5cff'],'menta':['MENTA','#19b37b'],'coral':['CORAL','#e24a5a']}
TITLES={'paginas':'CORRIDA DE PÁGINAS','sementes':'CORRIDA DE SEMENTES','pecas':'CORRIDA DE PEÇAS'}
PHASES=[('inicio','Acompanhe os totais'),('crescer','Os valores crescem'),('competir','Compare as barras'),('liderar','Confira a posição'),('ultrapassar','Observe a diferença'),('final','Total da simulação')]
OPS={'validar','check','render'}
def require(ok):
 if not ok:raise ValueError('contrato ou origem fora do permitido')
def canonical(x):return (json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(',',':'),allow_nan=False)+'\n').encode('utf-8')
def digest(b):return hashlib.sha256(b).hexdigest()
def fields(x,ks):require(type(x) is dict and set(x)==set(ks))
def unique(pairs):
 d={}
 for k,v in pairs:
  require(k not in d);d[k]=v
 return d
def const(_):raise ValueError('constante JSON inválida')
def decode(raw,stem=None):
 require(type(raw) is bytes and len(raw)<=8192)
 x=json.loads(raw,object_pairs_hook=unique,parse_constant=const)
 fields(x,('schema','destino','operacao','pedido','peca','origem_sha256'))
 require(type(x['schema']) is int and x['schema']==2 and x['destino']=='github-public-review' and x['operacao'] in OPS)
 r,p=x['pedido'],x['peca']
 fields(r,('schema','id','motor','peca','modo'))
 require(type(r['schema']) is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova')
 require(all(type(r[k]) is str and SLUG.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 if stem is not None:require(stem==r['id'])
 fields(p,('motor','tipo','fps','tema','series'))
 require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps']) is int and p['fps']==60 and p['tema'] in TITLES)
 require(type(p['series']) is list and len(p['series'])==5)
 for row,id in zip(p['series'],LABELS):
  fields(row,('id','valores'));require(row['id']==id)
  v=row['valores'];require(type(v) is list and len(v)==7 and all(type(n)is int and 1<=n<=3200 for n in v))
  require(all(b-a>=60 for a,b in zip(v,v[1:])))
 # New route explicitly hashes normalized canonical public piece, not a private byte source.
 h=x['origem_sha256'];require(type(h)is str and SHA.fullmatch(h) and h==digest(canonical(p)))
 return x
def plan(x):
 p=x['peca'];rows={row['id']:LABELS[row['id']]+[row['valores']] for row in p['series']}
 beats=[];shots=[]
 for i,(id,line) in enumerate(PHASES):
  words=line.split()
  beats.append(dict(id=id,line=line,seconds=1.6,fundo='chart',words=[dict(word=w,key=j==len(words)-1,start=i*1.6+j*.48*1.6/len(words),end=i*1.6+(j+1)*.48*1.6/len(words)) for j,w in enumerate(words)]))
  shots.append(dict(id=id,start_frame=i*96,frames=96))
 return dict(id='nz',title=TITLES[p['tema']],size=[720,1280],fps=60,beats=beats,dataset=rows),shots
def compile_source(src):
 # Two precise edits of retained verified source. No client code or text interpolation.
 a=src.index("const ids=['manga'");b=src.index('const MAX=',a)
 src=src[:a]+"const ids=['manga','ceu','lilas','menta','coral'],K=[0,1.6,3.2,4.8,6.4,8,575/60],RUN=RS.story.dataset;\n"+src[b:]
 marker="text(g,'CORRIDA DE PÁGINAS',360,190"
 require(src.count(marker)==1)
 src=src.replace(marker,"text(g,RS.story.title,360,190")
 # Smaller title size for two longer allowed titles; chart geometry unchanged.
 src=src.replace("360,190,{font:F,size:48","360,190,{font:F,size:43",1)
 return src

def stage_data(x,root,out,source_rel,source_sha,compile_source,plan,stage_name,ready_state='bar_ready'):
 # Only trusted fixed original source; all user data stays declarative.
 scene=root/source_rel
 require(scene.is_file() and not scene.is_symlink())
 src=scene.read_bytes();require(digest(src)==source_sha)
 source=compile_source(src.decode());brief,shots=plan(x)
 op=x['operacao'];r=x['pedido']
 rec={**r,'envelope_schema':2,'operacao':op,'estado':'validated' if op=='validar' else ready_state,
      'sha256_peca_canonica':digest(canonical(x['peca'])),'origem_sha256_declarado':x['origem_sha256'],
      'sha256_fonte_historica':source_sha,'sha256_fonte_adaptada':digest(source.encode()),'sha256_brief_canonica':digest(canonical(brief)),
      'source_pin':PIN,'layout':[720,1280],'fps':60,'frames':576,'planos':shots,
      'render_interval':{'start_frame':0,'frames':576,'shot_id':None} if op=='render' else None,
      'originalidade':'IDENTIDADE_E_HASH_APENAS_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE',
      'audio':'mudo','render_executado':False,'master':False}
 if op!='validar':
  dest=out.parent/stage_name;dest.mkdir(exist_ok=False)
  (dest/'brief.json').write_bytes(canonical(brief))
  (dest/'story.js').write_text(source)
 return rec

def stage(x,root,out):
 return stage_data(x,root,out,'engines/reel/bar-race-gateway/scene-original.js',SOURCE_SHA,compile_source,plan,'bar-race-stage')

def materialize_kit(kit,src,brief):
 # Called only after verified pin, allowlist, all hashes and state check.
 dest=kit/'nz';dest.mkdir()
 shutil.copyfile(kit/'template/index.html',dest/'index.html')
 shutil.copyfile(kit/'LICENSE',dest/'LICENSE')
 (dest/'story.js').write_bytes(src)
 (dest/'brief.js').write_text('globalThis.STORY = '+json.dumps(json.loads(brief),ensure_ascii=False)+';\n')

def verify_pinned_kit(kit,archive,lock,pin,native_path):
 if kit:
  require(subprocess.check_output(['git','-C',str(kit),'rev-parse','HEAD'],text=True).strip()==pin)
  actual={str(f.relative_to(kit)) for f in kit.rglob('*') if f.is_file() and '.git' not in f.relative_to(kit).parts}
  require(actual==set(lock))
  for path,h in lock.items():require(digest((kit/path).read_bytes())==h)
  native=(kit/native_path).read_text()
 else:
  with zipfile.ZipFile(archive) as z:
   for path,h in lock.items():require(digest(z.read('source/reel-skills/'+path))==h)
   native=z.read('source/reel-skills/'+native_path).decode()
 return native

def check_data_kit(kit,archive,stage,receipt,motor,lock,native_path,helper_keys,check_path,ready_state='bar_ready'):
 # archive only offline local regression; workflow uses verified Git checkout and exact allowlist.
 r=json.loads(receipt.read_bytes());require(r['motor']==motor and r['estado']==ready_state and r['operacao'] in {'check','render'})
 src=(stage/'story.js').read_bytes();brief=(stage/'brief.json').read_bytes()
 require(digest(src)==r['sha256_fonte_adaptada'] and digest(brief)==r['sha256_brief_canonica'])
 native=verify_pinned_kit(kit,archive,lock,PIN,native_path)
 for key in helper_keys:
  helper=next(l.strip() for l in native.splitlines() if l.startswith('  const '+key+' = '));require(helper in src.decode())
 cp=subprocess.run(['node',str(ROOT/check_path),str(stage/'story.js'),str(stage/'brief.json')],capture_output=True,text=True,timeout=15)
 require(cp.returncode==0);checks=json.loads(cp.stdout)
 if kit:materialize_kit(kit,src,brief)
 r.update(estado='state_checked',check_nativo_estados=checks,kit_lock='PASS',kit_checkout=bool(kit),render_executado=False)
 receipt.write_bytes(canonical(r))
 return checks

def check_kit(kit,archive,stage,receipt):
 return check_data_kit(kit,archive,stage,receipt,MOTOR,LOCK,'styles/data-and-charts/bar-race/story.js',('rank',),'engines/reel/bar-race-gateway/check.cjs')

def main():
 ap=argparse.ArgumentParser();g=ap.add_mutually_exclusive_group(required=True);g.add_argument('--kit',type=Path);g.add_argument('--archive',type=Path)
 ap.add_argument('--stage',type=Path,required=True);ap.add_argument('--receipt',type=Path,required=True);a=ap.parse_args()
 try:checks=check_kit(a.kit,a.archive,a.stage,a.receipt);print(json.dumps(checks))
 except (ValueError,TypeError,KeyError,AttributeError,RecursionError,OSError,zipfile.BadZipFile,subprocess.CalledProcessError,subprocess.TimeoutExpired,StopIteration):
  print('CHECK BLOQUEADO (sem payload)',file=sys.stderr);raise SystemExit(2)
if __name__=='__main__':main()
