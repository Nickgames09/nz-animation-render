"""Closed native Reel Flat Vector flying-fish library candidate.
Reuses the exact NZ fish geometry and palette; original historical story omitted.
"""
import hashlib,json,re,argparse,subprocess,tempfile,zipfile
from pathlib import Path
from nz_bar_race_fixture import LOCK as BAR_LOCK,verify_pinned_kit,materialize_kit
MOTOR='reel-skills-flat-vector';FRAMES=576
SOURCE_SHA='394b3de5e9a62c794c1484a818e66512d69dadb4ff262ba41f1eb7bcfcd809ac'
UPSTREAM_SHA='33cd34be452cf855bfa45bde773d42fa779ca1f1b207f78871274050d4b7eef2'
SOURCE_BLOB='6e552776643064a5c053fbab5deba23b3edd1214'
PIN='abb8f8b0849714fe220bf7a8c49b4e00b6e96079'
TRACKS=('ondas','arco','descida')
ROOT=Path(__file__).resolve().parents[1]
REL=Path('engines/reel/flat-fish-gateway')
STYLE='styles/flat-and-sticker/flat-vector/'
HELPERS_SHA='a1324f90c1b5d65273becc2435e4a28ee72359eba4f09762dccff6691dd8e008'
LOCK={k:v for k,v in BAR_LOCK.items() if not k.startswith('styles/')}
LOCK.update({STYLE+'story.js':UPSTREAM_SHA,STYLE+'SKILL.md':'cf5be2c5e3340abae02c48722c9989d494659d60219328fb425e167ec01806d6'})

SLUG=re.compile(r'[a-z][a-z0-9_-]{0,45}\Z')
def require(ok):
 if not ok:raise ValueError('Contrato do peixe rejeitado')
def canonical(x):return (json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n').encode()
def digest(b):return hashlib.sha256(b).hexdigest()
def fields(x,ks):require(type(x)is dict and set(x)==set(ks))
def unique(pairs):
 d={}
 for k,v in pairs:require(k not in d);d[k]=v
 return d
def decode(raw,stem=None):
 require(type(raw)is bytes and 1<=len(raw)<=8192)
 x=json.loads(raw,object_pairs_hook=unique,parse_constant=lambda _:require(False))
 fields(x,('schema','destino','operacao','pedido','peca','origem_sha256'))
 require(type(x['schema'])is int and x['schema']==2 and x['destino']=='github-public-review' and x['operacao'] in ('validar','check','render'))
 r,p=x['pedido'],x['peca'];fields(r,('schema','id','motor','peca','modo'));fields(p,('motor','tipo','fps','parametros'))
 require(type(r['schema'])is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova')
 require(all(type(r[k])is str and SLUG.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 if stem is not None:require(stem==r['id'])
 require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps'])is int and p['fps']==60)
 q=p['parametros'];fields(q,('especie','acao','trajeto'))
 require(q['especie']=='peixe-voador' and q['acao']=='nadar' and type(q['trajeto'])is str and q['trajeto'] in TRACKS)
 require(type(x['origem_sha256'])is str and x['origem_sha256']==digest(canonical(p)))
 return x
def signature(x):
 q=decode(canonical(x))['peca']['parametros']
 return (q['especie'],q['acao'],q['trajeto'])
IDS=('entrada','ritmo','trajeto','cauda','continua','saida')
def plan(x):
 x=decode(canonical(x));q=x['peca']['parametros']
 # Technical plate, not a factual story or the old sequence. No captions/audio.
 beats=[dict(id=i,line='',seconds=1.6,words=[]) for i in IDS]
 shots=[dict(id=i,start_frame=k*96,frames=96,texto='',destaque=None) for k,i in enumerate(IDS)]
 return dict(id='nz',title='Biblioteca NZ · nado técnico',size=[720,1280],fps=60,beats=beats,fish=q),shots
def extract_helpers(up):
 require(type(up)is bytes and digest(up)==UPSTREAM_SHA)
 n=up.decode();keep=[]
 for k in ('const { seg,','const pill =','const tri ='):
  ls=[l for l in n.splitlines() if l.lstrip().startswith(k)]
  require(len(ls)==1 and ls[0].endswith(';'));keep.append(ls[0])
 result='\n'.join(keep).encode();require(digest(result)==HELPERS_SHA);return result
def compile_source(src,up):
 require(type(src)is bytes and digest(src)==SOURCE_SHA and type(up)is bytes)
 if digest(up)==UPSTREAM_SHA:up=extract_helpers(up)
 require(digest(up)==HELPERS_SHA)
 s=src.decode();keep=up.decode().splitlines()
 require(s.count('const oval=')==1 and s.count('const droplets=')==1)
 geom=s[s.index('const oval='):s.index('const droplets=')]
 code="""(() => {
"""+'\n'.join(keep)+"""
const config=RS.story.fish;
const ids=['entrada','ritmo','trajeto','cauda','continua','saida'];
if(RS.story.beats.map(b=>b.id).join('|')!==ids.join('|'))throw Error('IDs');
function pose(raw){
 const t=Math.max(0,Math.min(9.6,raw)),u=t/9.6;
 const x=205+300*u;
 let y=840;
 if(config.trajeto==='ondas')y=843+24*Math.sin(2*Math.PI*u);
 else if(config.trajeto==='arco')y=820+47*Math.sin(Math.PI*u);
 else if(config.trajeto==='descida')y=812+58*u*u*(3-2*u);
 else throw Error('Trajeto rejeitado');
 return {x,y,wing:0,world:100*t};
}
"""+geom+"""
function frame(g,k){const t=k.t,p=pose(t);sea(g,t,p.world);fish(g,t,p);}
function state(t){
 const p=pose(t),a=pose(t-.017),b=pose(t+.017),rot=Math.max(-.77,Math.min(.77,Math.atan2(b.y-a.y,Math.max(b.x-a.x,1))));
 return {...p,rot,tail:12*Math.sin(t*12)};
}
globalThis.nzFishState=state;
RS.cues=()=>[];
RS.define({scenes:ids.map(()=>frame),transition:'cut',transDur:0,caption:{y:1115,size:44,weight:900,mode:'line',color:C.white,key:C.peach},sound:{}});
})();
"""
 require(code.count('RS.define(')==1 and 'RS.rocket(' not in code and '2.57,7.0' not in code)
 return code.encode()
CONTEXT_JS=b"(function preferReadback(){\n const native=HTMLCanvasElement.prototype.getContext;\n const seen=new WeakSet();window.__fishReadbackContexts=0;\n HTMLCanvasElement.prototype.getContext=function(type,options){\n  const result=native.call(this,type,type==='2d'?{...(options||{}),willReadFrequently:true}:options);\n  if(type==='2d'&&!result)throw Error('Native 2D context unavailable: '+(this.id||'offscreen')+' '+JSON.stringify(options||{}));\n  if(type==='2d'&&result&&!seen.has(result)){seen.add(result);window.__fishReadbackContexts++;}\n  return result;\n };\n})();\n"
def build(x,src,up):
 x=decode(canonical(x));brief,shots=plan(x);p=x['peca']
 files={'request.json':canonical(x),'config.json':canonical(p['parametros']),'brief.json':canonical(brief),'story.js':compile_source(src,up),'context.js':CONTEXT_JS}
 r={**x['pedido'],'operacao':x['operacao'],'envelope_schema':2,'estado':'flat_fish_ready' if x['operacao']!='validar' else 'validated',
 'sha256_fonte_historica':SOURCE_SHA,'sha256_fonte_adaptada':digest(files['story.js']),'sha256_brief_canonica':digest(files['brief.json']),
 'sha256_peca_canonica':digest(canonical(p)),'origem_sha256_declarado':x['origem_sha256'],'config_sha256':digest(files['config.json']),
 'sha256_envelope_canonico':digest(files['request.json']),'stage_hashes':{k:digest(v) for k,v in files.items()},'source_pin':PIN,'source_blob':SOURCE_BLOB,'context_sha256':digest(CONTEXT_JS),'helpers_sha256':HELPERS_SHA,
 'parametros_normalizados':p['parametros'],'layout':[720,1280],'fps':60,'frames':FRAMES,'planos':shots,
 'render_interval':{'start_frame':0,'frames':FRAMES,'shot_id':None} if x['operacao']=='render' else None,
 'originalidade':'ASSINATURA_TRAJETO_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','audio':'mudo','render_executado':False,'master':False}
 return r,files
def check_bundle(r,f,src,up):
 fields(f,('request.json','config.json','brief.json','story.js','context.js'))
 x=decode(f['request.json']);rr,ff=build(x,src,up);require(all(r.get(k)==v for k,v in rr.items()) and ff==f);return x

def originals(root):
 result=[]
 for n,h in [('scene-original.js',SOURCE_SHA),('helpers.js',HELPERS_SHA)]:
  p=root/REL/n;require(p.is_file() and not p.is_symlink())
  b=p.read_bytes();require(digest(b)==h);result.append(b)
 return tuple(result)
def stage(x,root,out):
 r,f=build(x,*originals(root))
 if x['operacao']!='validar':
  dest=out.parent/'flat-fish-stage';dest.mkdir()
  for n,b in f.items():(dest/n).write_bytes(b)
 return r
def check_kit(kit,archive,stage,receipt):
 r=json.loads(receipt.read_bytes());require(stage.is_dir() and not stage.is_symlink());f={}
 for p in stage.iterdir():require(p.is_file() and not p.is_symlink());f[p.name]=p.read_bytes()
 src,helpers=originals(ROOT);x=check_bundle(r,f,src,helpers);require(x['operacao'] in ('check','render'))
 native=verify_pinned_kit(kit,archive,LOCK,PIN,STYLE+'story.js').encode();require(extract_helpers(native)==helpers)
 results=[]
 with tempfile.TemporaryDirectory() as td:
  d=Path(td)
  for t in TRACKS:
   p={**x['peca'],'parametros':{**x['peca']['parametros'],'trajeto':t}}
   _,ff=build({**x,'peca':p,'origem_sha256':digest(canonical(p))},src,helpers)
   for n in ('story.js','brief.json'):(d/n).write_bytes(ff[n])
   q=json.loads(subprocess.check_output(['node',str(ROOT/REL/'check.cjs'),str(d/'story.js'),str(d/'brief.json')],text=True,timeout=45))
   require(q['states']==576 and q['reverse']==576)
   results.append({'trajeto':t,**q})
 if kit:
  materialize_kit(kit,f['story.js'],f['brief.json'])
  index=kit/'nz/index.html';html=index.read_bytes();a=b'<script src="brief.js"></script>';require(html.count(a)==1 and b'context.js' not in html)
  index.write_bytes(html.replace(a,b'<script src="context.js"></script>\n'+a))
  (kit/'nz/context.js').write_bytes(CONTEXT_JS);r['index_sha256']=digest(index.read_bytes())
 binds={'config_sha256':r['config_sha256'],'source_sha256':r['sha256_fonte_adaptada'],'origin_sha256':r['origem_sha256_declarado'],'context_sha256':r['context_sha256'],'index_sha256':r.get('index_sha256')}
 checks={'samples':576,'boundary_cases':3,'cases':results,**binds}
 r.update(estado='state_checked',kit_lock='PASS',kit_checkout=bool(kit),check_nativo_estados=checks)
 receipt.write_bytes(canonical(r));return checks
def main():
 p=argparse.ArgumentParser();g=p.add_mutually_exclusive_group(required=True);g.add_argument('--kit',type=Path);g.add_argument('--archive',type=Path);p.add_argument('--stage',type=Path,required=True);p.add_argument('--receipt',type=Path,required=True);a=p.parse_args()
 try:print(json.dumps(check_kit(a.kit,a.archive,a.stage,a.receipt)))
 except (ValueError,KeyError,TypeError,OSError,subprocess.SubprocessError,zipfile.BadZipFile,StopIteration):raise SystemExit('CHECK BLOQUEADO')
if __name__=='__main__':main()
