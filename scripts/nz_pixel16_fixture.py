"""Closed Pixel 16-bit native motion library, derived from pinned NZ Lanterna60."""
from pathlib import Path
import argparse,hashlib,json,math,re,subprocess,sys,tempfile,zipfile
from nz_bar_race_fixture import ROOT,PIN,LOCK as BAR_LOCK,SLUG,SHA,OPS,require,fields,unique,const,canonical,digest,verify_pinned_kit,materialize_kit
MOTOR='reel-skills-pixel-16bit';FRAMES=660;READY='pixel16_ready';REL=Path('engines/reel/pixel-16bit-gateway');STYLE='styles/game-and-retro/pixel-16bit/'
SOURCE_SHA='a49d74482873a17aedf137af32efca72bb725f5beaef9e93773dd7a88adfb554'
SOURCE_BLOB='fd44a1419fd2d1b9a023718f9e29335e56e1b17c'
UPSTREAM_SHA='1fe7871de03d7a9e57a6a59cfaeca88d7c7059e87efd84d11a25710e9b3a2df2'
HELPERS_SHA='3bcb84e8bb60f2e0937b83379e5a58d27f45b8b228e6295e17bec9df77a5fa8b'
LOCK={k:v for k,v in BAR_LOCK.items() if not k.startswith('styles/')}
LOCK.update({STYLE+'story.js':UPSTREAM_SHA,STYLE+'SKILL.md':'6e4ebdef24b0d4b1e430947c1b30dbf6acb6ea71b4832407c4d342c6dc8ac968'})
PRESETS={
 'trilha-media':dict(start_x=44,lamp_x=266,post_x=390,pick_t=6.14,hang_t=9.66),
 'trilha-distante':dict(start_x=62,lamp_x=270,post_x=394,pick_t=6.24,hang_t=9.76),
 'trilha-curta':dict(start_x=80,lamp_x=264,post_x=396,pick_t=6.18,hang_t=9.82),
}
# Start x differs by complete 18-unit gait cycles, retaining the exact planted
# foot identities at the original brook approach. Other geometry is untouched.
IDS=('trilha','margem','pedras','pegar','subir','acender')
def decode(raw,stem=None):
 require(type(raw) is bytes and 1<=len(raw)<=8192)
 x=json.loads(raw,object_pairs_hook=unique,parse_constant=const)
 fields(x,('schema','destino','operacao','pedido','peca','origem_sha256'))
 require(type(x['schema']) is int and x['schema']==2 and x['destino']=='github-public-review' and type(x['operacao']) is str and x['operacao'] in OPS)
 r,p=x['pedido'],x['peca'];fields(r,('schema','id','motor','peca','modo'));fields(p,('motor','tipo','fps','parametros'))
 require(type(r['schema']) is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova')
 require(all(type(r[k]) is str and SLUG.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 if stem is not None:require(type(stem) is str and stem==r['id'])
 require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps']) is int and p['fps']==60)
 q=p['parametros'];fields(q,('trajeto',));require(type(q['trajeto']) is str and q['trajeto'] in PRESETS)
 require(type(x['origem_sha256']) is str and SHA.fullmatch(x['origem_sha256']) and x['origem_sha256']==digest(canonical(p)))
 return x
def signature(x):
 q=decode(canonical(x))['peca']['parametros'];return tuple(PRESETS[q['trajeto']].values())
def plan(x):
 x=decode(canonical(x));q=x['peca']['parametros'];beats=[];shots=[];pos=0
 # Technical movement plate, not a narrated story. Keep original segment clocks;
 # no caption, voice, or invented creative narrative.
 for id,n in zip(IDS,(108,108,108,108,108,120)):
  beats.append(dict(id=id,line='',seconds=n/60,words=[],fundo='bosque'))
  shots.append(dict(id=id,start_frame=pos,frames=n,texto='',destaque=None));pos+=n
 require(pos==FRAMES)
 return dict(id='nz',title='Biblioteca NZ · movimento em pixels',size=[720,1280],fps=60,beats=beats,pixel=dict(trajeto=q['trajeto'],**PRESETS[q['trajeto']])),shots
def extract_helpers(src):
 require(type(src) is bytes and digest(src)==UPSTREAM_SHA)
 lines=[]
 for k in ('{ seg, lerp, clamp, hash, fbm }','px','ball','hills'):
  a=[l for l in src.decode().splitlines() if l.startswith('  const '+k+' = ')]
  require(len(a)==1 and a[0].endswith(';'));lines.append(a[0])
 out='\n'.join(lines).encode();require(digest(out)==HELPERS_SHA);return out
def originals(root):
 result=[]
 for n,h in [('scene-original.js',SOURCE_SHA),('helpers.js',HELPERS_SHA)]:
  p=root/REL/n;require(p.is_file() and not p.is_symlink());b=p.read_bytes();require(digest(b)==h);result.append(b)
 return tuple(result)
def compile_source(src,helpers):
 require(type(src) is bytes and digest(src)==SOURCE_SHA and type(helpers) is bytes and digest(helpers)==HELPERS_SHA)
 s=src.decode()
 def replace(a,b,count=1):
  nonlocal s
  require(s.count(a)==count);s=s.replace(a,b)
 replace('var PICK_T=6.20,HANG_T=9.72,POST_X=392,LAMP_X=268;', 'const cfg=RS.story.pixel,START_X=cfg.start_x;\nvar PICK_T=cfg.pick_t,HANG_T=cfg.hang_t,POST_X=cfg.post_x,LAMP_X=cfg.lamp_x;')
 replace('walkingFeet(164,26)','walkingFeet(164,START_X)')
 replace('x=26+138*easeAt(t,0,3.25);feet=walkingFeet(x,26)','x=START_X+(164-START_X)*easeAt(t,0,3.25);feet=walkingFeet(x,START_X)')
 replace('Math.sin((x-26)*pi/9)','Math.sin((x-START_X)*pi/9)')
 replace('Math.sin((h.x-26)*pi/9)','Math.sin((h.x-START_X)*pi/9)',4)
 # Pinned pixelCaption assumes nonempty words when a box is present. This
 # technical movement library deliberately has none: preserve its native
 # caption helper for words, but skip it when the closed brief is silent.
 replace('caption:(g,k)=>RS.pixelCaption(g,k,','caption:(g,k)=>k.words.length&&RS.pixelCaption(g,k,')
 replace('RS.define({res:[144,256]',"""globalThis.nzPixelState=t=>{const h=heroAt(t),camera=cameraAt(t),lamp=lanternAt(t,h),hand=handAt(t,h);return {hero:h,camera,lamp,hand,level:payoffLevel(t),ground_at_feet:h.feet.map(f=>footGround(f.x))}};
globalThis.nzPixelProof={heroAt,cameraAt,lanternAt,handAt,footGround,payoffLevel,PICK_T,HANG_T,POST_X,LAMP_X,START_X};
RS.define({res:[144,256]""")
 code="RS.cues=()=>[];\n(() => {\n"+helpers.decode()+"\n"+s+"\n})();\n"
 require(code.count('RS.define(')==1 and 'rocket' not in code.lower() and 'telemetry' not in code.lower())
 return code.encode()
CONTEXT_JS=b"""(function preferReadbackContexts(){
 const native=HTMLCanvasElement.prototype.getContext;const seen=new WeakSet();window.__pixel16ReadbackContexts=0;
 HTMLCanvasElement.prototype.getContext=function(type,options){
  const result=native.call(this,type,type==='2d'?{...(options||{}),willReadFrequently:true}:options);
  if(type==='2d'&&result&&!seen.has(result)){seen.add(result);window.__pixel16ReadbackContexts++;}
  return result;
 };
})();\n"""
def build(x,src,helpers):
 x=decode(canonical(x));brief,shots=plan(x);p=x['peca'];r=x['pedido'];op=x['operacao']
 files={'request.json':canonical(x),'config.json':canonical(p['parametros']),'brief.json':canonical(brief),'story.js':compile_source(src,helpers),'context.js':CONTEXT_JS}
 rec={**r,'envelope_schema':2,'operacao':op,'estado':'validated' if op=='validar' else READY,
 'sha256_peca_canonica':digest(canonical(p)),'origem_sha256_declarado':x['origem_sha256'],
 'source_proof_commit':'4d1522a60fe102e7c3caeb44d0129c49eaa45b3e','source_blob':SOURCE_BLOB,
 'sha256_fonte_historica':SOURCE_SHA,'sha256_fonte_adaptada':digest(files['story.js']),'helpers_sha256':HELPERS_SHA,
 'sha256_brief_canonica':digest(files['brief.json']),'config_sha256':digest(files['config.json']),
 'sha256_envelope_canonico':digest(files['request.json']),'stage_hashes':{k:digest(v) for k,v in files.items()},
 'source_pin':PIN,'context_sha256':digest(CONTEXT_JS),'parametros_normalizados':p['parametros'],
 'layout':[720,1280],'native_grid':[144,256],'pixel_scale':5,'fps':60,'frames':FRAMES,'planos':shots,
 'render_interval':{'start_frame':0,'frames':FRAMES,'shot_id':None} if op=='render' else None,
 'originalidade':'ASSINATURA_TRAJETO_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','audio':'mudo','render_executado':False,'master':False}
 return rec,files
def stage(x,root,out):
 rec,files=build(x,*originals(root))
 if x['operacao']!='validar':
  dest=out.parent/'pixel-16bit-stage';dest.mkdir(exist_ok=False)
  for n,b in files.items():(dest/n).write_bytes(b)
 return rec
def check_bundle(r,files,src,h):
 fields(files,('request.json','config.json','brief.json','story.js','context.js'))
 x=decode(files['request.json']);rr,ff=build(x,src,h)
 require(r['estado']==READY and set(rr)<=set(r) and all(canonical(r[k])==canonical(v) for k,v in rr.items()) and ff==files)
 return x
def check_boundaries(src,h):
 checks=[]
 with tempfile.TemporaryDirectory() as td:
  t=Path(td)
  for variant in PRESETS:
   p={'motor':MOTOR,'tipo':'prova','fps':60,'parametros':{'trajeto':variant}}
   x={'schema':2,'destino':'github-public-review','operacao':'check','pedido':{'schema':1,'id':'unit-pixel-'+variant,'peca':'unit-pixel-'+variant,'motor':MOTOR,'modo':'prova'},'peca':p,'origem_sha256':digest(canonical(p))}
   _,f=build(x,src,h)
   for n in ('story.js','brief.json'):(t/n).write_bytes(f[n])
   cp=subprocess.run(['node',str(ROOT/REL/'check.cjs'),str(t/'story.js'),str(t/'brief.json')],capture_output=True,text=True,timeout=75)
   if cp.returncode:raise ValueError('Native state probe failed: '+cp.stderr[-600:])
   q=json.loads(cp.stdout)
   require(q['samples']==q['reverse']==q['state_unique']==FRAMES and q['contacts']>=660 and q['wet_planted']==0 and q['carry_contacts']>80 and q['max_step']<=3 and q['max_transition']<.12 and q['pixel_draws']>660*100)
   checks.append({'trajeto':variant,**q})
 require(len({c['trajectory_sha256'] for c in checks})==len(PRESETS))
 return checks
def check_kit(kit,archive,stage,receipt):
 r=json.loads(receipt.read_bytes());require(stage.is_dir() and not stage.is_symlink());f={}
 for p in stage.iterdir():require(p.is_file() and not p.is_symlink());f[p.name]=p.read_bytes()
 src,h=originals(ROOT);x=check_bundle(r,f,src,h);require(x['operacao'] in ('check','render'))
 native=verify_pinned_kit(kit,archive,LOCK,PIN,STYLE+'story.js').encode();require(extract_helpers(native)==h)
 cases=check_boundaries(src,h);selected=next(c for c in cases if c['trajeto']==x['peca']['parametros']['trajeto'])
 if kit:
  materialize_kit(kit,f['story.js'],f['brief.json'])
  index=kit/'nz/index.html';a=b'<script src="brief.js"></script>';html=index.read_bytes();require(html.count(a)==1 and b'context.js' not in html)
  index.write_bytes(html.replace(a,b'<script src="context.js"></script>\n'+a));(kit/'nz/context.js').write_bytes(CONTEXT_JS)
  r['index_sha256']=digest(index.read_bytes());r['runtime_brief_sha256']=digest((kit/'nz/brief.js').read_bytes())
 binds={'config_sha256':r['config_sha256'],'source_sha256':r['sha256_fonte_adaptada'],'origin_sha256':r['origem_sha256_declarado'],'context_sha256':r['context_sha256'],'index_sha256':r.get('index_sha256'),'runtime_brief_sha256':r.get('runtime_brief_sha256')}
 checks={'samples':FRAMES,'boundary_cases':len(cases),'cases':cases,'selected':selected,**binds}
 r.update(estado='state_checked',check_nativo_estados=checks,kit_lock='PASS',kit_checkout=bool(kit),render_executado=False)
 receipt.write_bytes(canonical(r));return checks
def main():
 p=argparse.ArgumentParser();g=p.add_mutually_exclusive_group(required=True);g.add_argument('--kit',type=Path);g.add_argument('--archive',type=Path);p.add_argument('--stage',type=Path,required=True);p.add_argument('--receipt',type=Path,required=True);a=p.parse_args()
 try:print(json.dumps(check_kit(a.kit,a.archive,a.stage,a.receipt)))
 except (ValueError,TypeError,KeyError,AttributeError,RecursionError,OSError,zipfile.BadZipFile,subprocess.SubprocessError,StopIteration):print('CHECK BLOQUEADO (sem payload)',file=sys.stderr);raise SystemExit(2)
if __name__=='__main__':main()

