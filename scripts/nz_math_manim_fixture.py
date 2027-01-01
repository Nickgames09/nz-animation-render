"""Math Manim: constrained area-preserving native Reel adapter. No client code."""
import argparse,json,sys,zipfile,subprocess,tempfile,itertools
from pathlib import Path
from nz_bar_race_fixture import ROOT,PIN,LOCK as BAR_LOCK,SLUG,SHA,OPS,require,fields,unique,const,canonical,digest,verify_pinned_kit,materialize_kit
MOTOR='reel-skills-math-manim';FRAMES=576;READY='math_manim_ready'
STYLE='styles/data-and-charts/math-manim/';REL='engines/reel/math-manim-gateway/'
SOURCE_SHA='aada6c3b30e8fc43813ec7a239877ce710e53b0fe3dc3349eea2b580aa8efebd'
LOCK={k:v for k,v in BAR_LOCK.items() if not k.startswith('styles/')}
LOCK.update({STYLE+'SKILL.md':'ef9ee33682a2b3963c74bd1499839e2b17881f4cdfb705b9c70e4fd54deb90eb',STYLE+'story.js':'6189ce63609ac282e225a232bb6f2776c0ec58df3135220d4778d6121f80adb7'})
PARAMS=('base','altura','inclinacao')
# Trusted page-local renderer setting. Only the generated Math Manim HTML loads it.
CONTEXT_JS=b'''(function preferReadbackContexts(){
 const native=HTMLCanvasElement.prototype.getContext;
 const seen=new WeakSet();window.__mathReadbackContexts=0;
 HTMLCanvasElement.prototype.getContext=function(type,options){
  const result=native.call(this,type,type==='2d'?{...(options||{}),willReadFrequently:true}:options);
  if(type==='2d'&&result&&!seen.has(result)){seen.add(result);window.__mathReadbackContexts++;}
  return result;
 };
})();\n'''

def decode(raw,stem=None):
 require(type(raw)is bytes and 1<=len(raw)<=8192)
 x=json.loads(raw,object_pairs_hook=unique,parse_constant=const)
 fields(x,('schema','destino','operacao','pedido','peca','origem_sha256'))
 require(type(x['schema'])is int and x['schema']==2 and x['destino']=='github-public-review' and type(x['operacao'])is str and x['operacao'] in OPS)
 r,p=x['pedido'],x['peca'];fields(r,('schema','id','motor','peca','modo'));fields(p,('motor','tipo','fps','parametros'))
 require(type(r['schema'])is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova')
 require(all(type(r[k])is str and SLUG.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 if stem is not None:require(stem==r['id'])
 require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps'])is int and p['fps']==60)
 q=p['parametros'];fields(q,PARAMS)
 for k,lo,hi in (('base',350,390),('altura',240,270),('inclinacao',120,145)):require(type(q[k])is int and lo<=q[k]<=hi)
 require(tuple(q[k] for k in PARAMS)!=(370,260,140))
 h=x['origem_sha256'];require(type(h)is str and SHA.fullmatch(h) and h==digest(canonical(p)))
 return x
def plan(x):
 phases=(('definir','Observe a figura'),('medir','Trace base e altura'),('separar','Separe o triângulo'),('mover','Translade sem deformar'),('encaixar','As peças se encaixam'),('concluir','A área permanece igual'))
 beats=[];shots=[]
 for i,(id,line) in enumerate(phases):
  w=line.split();beats.append(dict(id=id,line=line,seconds=1.6,words=[dict(word=v,key=j==len(w)-1,start=i*1.6+j*.48*1.6/len(w),end=i*1.6+(j+1)*.48*1.6/len(w)) for j,v in enumerate(w)]))
  shots.append(dict(id=id,start_frame=i*96,frames=96,texto=line,destaque=len(w)-1))
 return dict(id='nz',title='Geometria: Área conservada',size=[720,1280],fps=60,beats=beats,area=x['peca']['parametros']),shots
def original(root):
 f=root/REL/'scene-original.js';require(f.is_file() and not f.is_symlink());b=f.read_bytes();require(digest(b)==SOURCE_SHA);return b
def compile_source(src):
 require(type(src)is bytes and digest(src)==SOURCE_SHA)
 s=src.decode()
 edits=[
 ("const B=[[245,402],[615,402],[475,662],[245,662]], W=[[245,402],[245,662],[105,662]], P=[[245,402],[615,402],[475,662],[105,662]];",
  "const G=RS.story.area,BASE=G.base,HEIGHT=G.altura,SLANT=G.inclinacao,XL=245,YT=402,XR=XL+BASE,YB=YT+HEIGHT,X0=XL-SLANT,X1=XR-SLANT,DROP=HEIGHT+10; const B=[[XL,YT],[XR,YT],[X1,YB],[XL,YB]],W=[[XL,YT],[XL,YB],[X0,YB]],P=[[XL,YT],[XR,YT],[X1,YB],[X0,YB]];"),
 ("370*phase(t,4.1,6.05),y=270*","BASE*phase(t,4.1,6.05),y=DROP*"),
 ("const pose=t=>","const introLift=t=>120*(1-clamp(t/2.75)); const pose=t=>"),
 (" const p=pose(t),q=phase(t,0,1.45),cut=phase(t,1.65,2.75);",
  " g.save();g.translate(0,introLift(t)); const p=pose(t),q=phase(t,0,1.45),cut=phase(t,1.65,2.75);"),
 (" if(t<2.75)eq(g,"," g.restore(); if(t<2.75)eq(g,"),

 ("p.x<369.5","p.x<BASE-.5"),
 ("[105,702],[475,702],C.a,d,'b',290,747","[X0,YB+40],[X1,YB+40],C.a,d,'b',(X0+X1)/2,YB+85"),
 ("[648,402],[648,662],C.h,d,'h',674,532","[648,YT],[648,YB],C.h,d,'h',674,YT+HEIGHT/2"),
 ("[[245,402],[245,662]],C.w","[[XL,YT],[XL,YB]],C.w"),
 ("[[245,402],[245,662]],C.dim","[[XL,YT],[XL,YB]],C.dim"),
 ("RS.arrow(g,245,978,lerp(245,615,","RS.arrow(g,XL,978,lerp(XL,XR,"),
 ("right=245+370*sweep","right=XL+BASE*sweep"),
 ("g.rect(245,402,370,260)","g.rect(XL,YT,BASE,HEIGHT)"),
 ("g.fillRect(245,402,370*sweep,260)","g.fillRect(XL,YT,BASE*sweep,HEIGHT)"),
 ("245+74*j","XL+BASE*j/5"),
 ("[[xx,402],[xx,662]]","[[xx,YT],[xx,YB]]"),
 ("[[245,402+65*j],[right,402+65*j]]","[[XL,YT+HEIGHT*j/4],[right,YT+HEIGHT*j/4]]"),
 ("[[right,402],[right,662]]","[[right,YT],[right,YB]]"),
 ("g.strokeRect(245,402,370,260)","g.strokeRect(XL,YT,BASE,HEIGHT)"),
 ("[245,702],[615,702],C.a,r,'b',430,752","[XL,YB+40],[XR,YB+40],C.a,r,'b',(XL+XR)/2,YB+90"),
 ("[648,402],[648,662],C.h,r,'h',674,532","[648,YT],[648,YB],C.h,r,'h',674,YT+HEIGHT/2"),
 ("if(globalThis.NZ_AREA_TEST)globalThis.NZ_AREA_TEST={pose,poly,B,W,P};",
  "const state=t=>({introLift:introLift(t),outline:phase(t,0,1.45),cut:phase(t,1.65,2.75),dims:phase(t,1.05,2.25),pose:pose(t),sweep:clamp((t-7.75)/1.84),eq:phase(t,7.75,9.55),rect:phase(t,7.3,8.15)}); globalThis.nzAreaState=state; if(globalThis.NZ_AREA_TEST)globalThis.NZ_AREA_TEST={pose,state,B,W,P};")
 ]
 for a,b in edits:require(s.count(a)==1);s=s.replace(a,b)
 return s.encode()
def build(x,src):
 x=decode(canonical(x));brief,shots=plan(x);p=x['peca'];op=x['operacao']
 files={'request.json':canonical(x),'config.json':canonical(p['parametros']),'brief.json':canonical(brief),'story.js':compile_source(src),'context.js':CONTEXT_JS}
 r={**x['pedido'],'envelope_schema':2,'operacao':op,'estado':'validated' if op=='validar' else READY,
 'sha256_peca_canonica':digest(canonical(p)),'origem_sha256_declarado':x['origem_sha256'],'sha256_fonte_historica':SOURCE_SHA,
 'sha256_fonte_adaptada':digest(files['story.js']),'sha256_brief_canonica':digest(files['brief.json']),'config_sha256':digest(files['config.json']),
 'sha256_envelope_canonico':digest(files['request.json']),'context_sha256':digest(files['context.js']),'parametros_normalizados':p['parametros'],'stage_hashes':{k:digest(v) for k,v in files.items()},'source_pin':PIN,
 'layout':[720,1280],'fps':60,'frames':FRAMES,'planos':shots,'render_interval':{'start_frame':0,'frames':FRAMES,'shot_id':None} if op=='render' else None,
 'originalidade':'IDENTIDADE_E_HASH_APENAS_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','audio':'mudo','render_executado':False,'master':False}
 return r,files
def stage(x,root,out):
 r,f=build(x,original(root))
 if x['operacao']!='validar':
  d=out.parent/'math-manim-stage';d.mkdir(exist_ok=False)
  for k,v in f.items():(d/k).write_bytes(v)
 return r
def check_bundle(rec,actual,src):
 require(type(actual)is dict and set(actual)=={'request.json','config.json','brief.json','story.js','context.js'})
 x=decode(actual['request.json']);r,f=build(x,src)
 require(r['estado']==READY and rec['estado']==READY and all(rec.get(k)==v for k,v in r.items()) and actual==f)
 return x,r
def check_states(story,brief):
 cp=subprocess.run(['node',str(ROOT/REL/'check.cjs'),str(story),str(brief)],capture_output=True,text=True,timeout=30)
 require(cp.returncode==0);q=json.loads(cp.stdout)
 require(q['samples']==FRAMES and q['reverseChecks']==FRAMES and q['areaChecks']==FRAMES and q['collision']==0 and q['endpoint'] is True and q['state_unique']==576 and q['introFrames']==165 and q['introDisplacement']==120 and 0<q['maxIntroStep']<1)
 return q
BOUNDARIES=tuple(itertools.product((350,390),(240,270),(120,145)))+((360,250,128),)
def check_boundaries(src):
 checks=[]
 with tempfile.TemporaryDirectory() as td:
  t=Path(td)
  for a,b,c in BOUNDARIES:
   p={'motor':MOTOR,'tipo':'prova','fps':60,'parametros':dict(zip(PARAMS,(a,b,c)))}
   x={'schema':2,'destino':'github-public-review','operacao':'check','pedido':{'schema':1,'id':'unit-math-boundary','motor':MOTOR,'peca':'unit-math-boundary','modo':'prova'},'peca':p,'origem_sha256':digest(canonical(p))}
   _,f=build(x,src)
   for n in ('story.js','brief.json'):(t/n).write_bytes(f[n])
   checks.append(check_states(t/'story.js',t/'brief.json'))
 require(len(checks)==len(BOUNDARIES));return checks
def materialize_math_kit(kit,files):
 # Called only after the original kit and the stage are hash-verified.
 require(files['context.js']==CONTEXT_JS)
 materialize_kit(kit,files['story.js'],files['brief.json'])
 d=kit/'nz';index=d/'index.html';raw=index.read_bytes()
 anchor=b'<script src="brief.js"></script>'
 require(raw.count(anchor)==1 and b'context.js' not in raw)
 adapted=raw.replace(anchor,b'<script src="context.js"></script>\n'+anchor,1)
 (d/'context.js').write_bytes(files['context.js']);index.write_bytes(adapted)
 return digest(adapted)
def check_kit(kit,archive,stage,receipt):
 r=json.loads(receipt.read_bytes());require(stage.is_dir() and not stage.is_symlink());actual={}
 for p in stage.iterdir():require(p.is_file() and not p.is_symlink());actual[p.name]=p.read_bytes()
 _,_=check_bundle(r,actual,original(ROOT))
 native=verify_pinned_kit(kit,archive,LOCK,PIN,STYLE+'story.js')
 eq=next(l.strip() for l in native.splitlines() if l.startswith('  const eq = '));require(eq in actual['story.js'].decode())
 checks=check_states(stage/'story.js',stage/'brief.json')
 if kit:
  checks['boundary_cases']=len(check_boundaries(original(ROOT)))
  r['index_sha256']=materialize_math_kit(kit,actual);checks['index_sha256']=r['index_sha256']
 checks.update(config_sha256=r['config_sha256'],source_sha256=r['sha256_fonte_adaptada'],origin_sha256=r['origem_sha256_declarado'],context_sha256=r['context_sha256'])
 r.update(estado='state_checked',check_nativo_estados=checks,kit_lock='PASS',kit_checkout=bool(kit),render_executado=False)
 receipt.write_bytes(canonical(r));return checks
def main():
 ap=argparse.ArgumentParser();g=ap.add_mutually_exclusive_group(required=True);g.add_argument('--kit',type=Path);g.add_argument('--archive',type=Path);ap.add_argument('--stage',type=Path,required=True);ap.add_argument('--receipt',type=Path,required=True);a=ap.parse_args()
 try:print(json.dumps(check_kit(a.kit,a.archive,a.stage,a.receipt)))
 except (ValueError,TypeError,KeyError,AttributeError,RecursionError,OSError,zipfile.BadZipFile,subprocess.SubprocessError,StopIteration):print('CHECK BLOQUEADO (sem payload)',file=sys.stderr);raise SystemExit(2)
if __name__=='__main__':main()
