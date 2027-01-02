"""Local, closed Sticker Explainer candidate; adapts the pinned native Reel geometry."""
import hashlib,json,re,subprocess,tempfile,argparse,sys,zipfile,os
from pathlib import Path
from nz_bar_race_fixture import ROOT,PIN,LOCK as BAR_LOCK,verify_pinned_kit,materialize_kit
MOTOR='reel-skills-sticker-explainer';FRAMES=576
SOURCE_SHA='37b7f0a58079c2fcd990407d99a687d9ebd57e14551482ec325798f177e26bf2'
UPSTREAM_SHA='2a61da64c3b2b64c256bd593ef390da32f369331dc48a963ddd300d1e38152d3'
HELPERS_SHA='4313cbb21f239ce36c366d277f485b275634fcec5510e604fe342b41f32dddf2'
REL='engines/reel/sticker-explainer-gateway/'
STYLE='styles/flat-and-sticker/sticker-explainer/'
LOCK={k:v for k,v in BAR_LOCK.items() if not k.startswith('styles/')}
LOCK.update({STYLE+'story.js':UPSTREAM_SHA,STYLE+'SKILL.md':'0967816e7c75670304c26ea827b3baf24538f24bc1a294e8183addd5ff4e6ba5'})
PROFILES={
 'escola':{'title':'Mochila da aula','labels':['CADERNO','LÁPIS','BORRACHA'],'order':[1,0,2],'lines':['Hora da aula','Pegue o lápis','Guarde o caderno','Leve a borracha','Feche a mochila','Material pronto']},
 'lanche':{'title':'Mochila do lanche','labels':['SANDUÍCHE','SUCO','MAÇÃ'],'order':[2,1,0],'lines':['Hora do lanche','Pegue a maçã','Guarde o suco','Leve o sanduíche','Feche a mochila','Lanche pronto']},
 'atelie':{'title':'Mochila do ateliê','labels':['BLOCO','PINCEL','PALETA'],'order':[0,2,1],'lines':['Hora de pintar','Pegue o bloco','Guarde a paleta','Leve o pincel','Feche a mochila','Arte pronta']}
}
ART={
 'escola':[
 "art.map=make(135,110,g=>{rect(g,8,6,117,99,8,C.blue);rect(g,20,14,96,83,5,'#fff0a9');for(let j=0;j<5;j++)RS.line(g,[[31,25+13*j],[103,25+13*j]],'#8aa2bc',3);for(let j=0;j<5;j++)o(g,17,18+18*j,5,7,C.grey);});",
 "art.bottle=make(91,142,g=>{rect(g,32,18,27,96,5,C.yellow);rect(g,32,4,27,20,5,C.red);fill(g,[[32,114],[45,136],[59,114]],'#e4ba81');fill(g,[[42,130],[45,136],[49,130]],INK);RS.line(g,[[40,28],[40,104]],'#fff0ab',3);});",
 "art.torch=make(125,115,g=>{g.save();g.translate(62,57);g.rotate(-.18);rect(g,-49,-28,98,56,12,'#ff9d95');rect(g,-10,-28,59,56,5,C.blue);RS.line(g,[[2,-20],[2,20]],'#fff',4);g.restore();});"],
 'lanche':[
 "art.map=make(135,110,g=>{fill(g,[[8,88],[67,8],[127,88],[118,103],[16,103]],'#e7a963');fill(g,[[11,83],[67,13],[123,83]],C.green);fill(g,[[16,76],[67,8],[119,76]],'#ffe6ad');for(let j=0;j<4;j++)o(g,42+15*j,58+j%2*10,3,2,'#caa36f',null);});",
 "art.bottle=make(91,142,g=>{rect(g,12,27,67,109,9,C.yellow);fill(g,[[12,27],[33,8],[75,8],[79,27]],'#f2bb57');RS.line(g,[[61,20],[69,4],[77,4]],C.red,5);o(g,46,78,18,18,C.red);o(g,41,74,6,7,'#ffd98d',null);});",
 "art.torch=make(125,115,g=>{o(g,44,66,35,40,C.red);o(g,79,66,35,40,C.red);RS.line(g,[[62,34],[66,9]],INK,7);fill(g,[[66,22],[92,5],[106,18],[80,27]],C.green);o(g,33,55,9,15,'#ff9d95',null);});"],
 'atelie':[
 "art.map=make(135,110,g=>{rect(g,13,10,111,94,8,C.purple);rect(g,22,5,98,89,7,'#fff2d5');RS.line(g,[[34,73],[58,42],[82,65],[106,26]],C.green,5);o(g,98,18,7,7,C.yellow);});",
 "art.bottle=make(91,142,g=>{rect(g,35,54,21,82,8,'#d5a46c');rect(g,32,43,27,19,4,C.grey);fill(g,[[32,43],[36,15],[45,5],[55,15],[59,43]],C.purple);RS.line(g,[[43,73],[43,117]],'#fff0a9',3);});",
 "art.torch=make(125,115,g=>{o(g,63,58,54,45,'#e7a963');o(g,92,73,13,16,'#f2ecfe');for(const [x,y,c] of [[32,50,C.red],[48,30,C.yellow],[75,30,C.blue],[49,82,C.green]])o(g,x,y,11,10,c);});"]
}
SLUG=re.compile(r'[a-z][a-z0-9_-]{0,45}\Z')
def require(ok):
 if not ok:raise ValueError('Contrato Sticker Explainer rejeitado')
def canonical(x):return (json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n').encode()
def digest(x):return hashlib.sha256(x).hexdigest()
def fields(x,ks):require(type(x)is dict and set(x)==set(ks))
def unique(pairs):
 x={}
 for k,v in pairs:require(k not in x);x[k]=v
 return x
def decode(raw,stem=None):
 require(type(raw)is bytes and 1<=len(raw)<=8192)
 x=json.loads(raw,object_pairs_hook=unique,parse_constant=lambda _:require(False))
 fields(x,('schema','destino','operacao','pedido','peca','origem_sha256'))
 require(type(x['schema'])is int and x['schema']==2 and x['destino']=='github-public-review' and x['operacao'] in ('validar','check','render'))
 r,p=x['pedido'],x['peca'];fields(r,('schema','id','motor','peca','modo'));fields(p,('motor','tipo','fps','perfil'))
 require(type(r['schema'])is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova')
 require(all(type(r[k])is str and SLUG.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 if stem is not None:require(stem==r['id'])
 require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps'])is int and p['fps']==60 and type(p['perfil'])is str and p['perfil'] in PROFILES)
 require(type(x['origem_sha256'])is str and x['origem_sha256']==digest(canonical(p)))
 return x
def signature(x):
 p=PROFILES[decode(canonical(x))['peca']['perfil']];return tuple(p['labels'][i] for i in p['order'])
def plan(x):
 x=decode(canonical(x));p=x['peca'];cfg=PROFILES[p['perfil']]
 ids=('preparar','item1','item2','item3','fechar','pronto')
 beats=[];shots=[]
 for i,(id,line) in enumerate(zip(ids,cfg['lines'])):
  words=line.split()
  beats.append(dict(id=id,line=line,seconds=1.6,words=[dict(word=w,key=j==len(words)-1,start=i*1.6+j*.48*1.6/len(words),end=i*1.6+(j+1)*.48*1.6/len(words)) for j,w in enumerate(words)]))
  shots.append(dict(id=id,start_frame=i*96,frames=96,texto=line,destaque=len(words)-1))
 return dict(id='nz',title=cfg['title'],size=[720,1280],fps=60,beats=beats,sticker={'perfil':p['perfil'],'order':cfg['order'],'labels':cfg['labels']}),shots
def extract_helpers(upstream):
 require(type(upstream)is bytes and digest(upstream)==UPSTREAM_SHA)
 native=upstream.decode()
 keep=[]
 for key in ('{ seg, lerp, clamp, hash, E, disc, rr, text }','make','stick','note','bend'):
  lines=[l for l in native.splitlines() if l.startswith('  const '+key+' = ')]
  require(len(lines)==1 and lines[0].endswith(';'));keep.append(lines[0])
 return ('\n'.join(keep)+'\n').encode()
def compile_source(src,helpers,piece):
 require(type(src)is bytes and digest(src)==SOURCE_SHA and type(helpers)is bytes and digest(helpers)==HELPERS_SHA)
 perfil=piece['perfil'];require(perfil in PROFILES);cfg=PROFILES[perfil];s=src.decode();keep=helpers.decode().splitlines()
 def replace(a,b):
  nonlocal s
  require(s.count(a)==1);s=s.replace(a,b,1)
 replace("const ids=['preparar','mapa','garrafa','lanterna','fechar','pronto'];","const ids=['preparar','item1','item2','item3','fechar','pronto'];")
 for key,art in zip(('map','bottle','torch'),ART[perfil]):
  lines=[l for l in s.splitlines() if l.startswith(' art.'+key+'=make(')];require(len(lines)==1);replace(lines[0],' '+art)
 starts=[None]*3
 for k,id in enumerate(cfg['order']):starts[id]=[1.75,3.35,4.95][k]
 replace('starts=[1.75,3.35,4.95]','starts='+json.dumps(starts,separators=(',',':')))
 replace("const labels=['MAPA','ÁGUA','LUZ']","const labels="+json.dumps(cfg['labels'],ensure_ascii=False,separators=(',',':')))
 first=cfg['order'][0];bend=((166,225,280),(360,360,360),(554,495,440))[first]
 replace('166,535,225,600,280,655',f'{bend[0]},535,{bend[1]},600,{bend[2]},655')
 # Start the supported bag lift before the closure eases to a halt; finish the natural lift just after the last sample.
 replace('lift=ph(t,8.05,9.58)','lift=ph(t,7.55,9.68)')
 # Give the preparation beat a real bag landing; the V2 full-frame gate measured 0.966667–1.6s freeze.
 replace('bagY=804-20*settle-58*lift','bagY=804-70*(1-ph(t,.70,1.73))-20*settle-58*lift')
 replace('return {bagY,settle,lift,items:','return {bagY,settle,lift,frogRot:-.04+.04*Math.sin(t*1.8),cameraZoom:1+.02*ph(t,0,6.4)+.035*lift,items:')
 replace('z=1+.02*ph(t,0,6.4)+.035*p.lift','z=p.cameraZoom')
 replace('rot:-.04+.04*Math.sin(t*1.8)','rot:p.frogRot')
 replace('if(globalThis.NZ_STICKER_TEST)globalThis.NZ_STICKER_TEST={pose};','globalThis.nzStickerState=pose;if(globalThis.NZ_STICKER_TEST)globalThis.NZ_STICKER_TEST={pose};')
 code="(() => {\n"+'\n'.join(keep)+"\n"+s+"\n})();\n"
 require(code.count('RS.define(')==1 and 'rocket' not in code.lower() and 'telemetry' not in code.lower())
 return code.encode()

# Materialize the reviewed original runtime only after exact pin/allowlist checks.
CONTEXT_JS=b'''(function preferReadbackContexts(){
 const native=HTMLCanvasElement.prototype.getContext;
 const seen=new WeakSet();window.__stickerReadbackContexts=0;
 HTMLCanvasElement.prototype.getContext=function(type,options){
  const result=native.call(this,type,type==='2d'?{...(options||{}),willReadFrequently:true}:options);
  if(type==='2d'&&result&&!seen.has(result)){seen.add(result);window.__stickerReadbackContexts++;}
  return result;
 };
})();\n'''
def build(x,src,helpers):
 x=decode(canonical(x));brief,shots=plan(x);p=x['peca']
 f={'request.json':canonical(x),'config.json':canonical({'perfil':p['perfil']}),'brief.json':canonical(brief),'story.js':compile_source(src,helpers,p),'context.js':CONTEXT_JS}
 r={**x['pedido'],'envelope_schema':2,'operacao':x['operacao'],'estado':'sticker_ready' if x['operacao']!='validar' else 'validated',
 'sha256_peca_canonica':digest(canonical(p)),'origem_sha256_declarado':x['origem_sha256'],'sha256_fonte_historica':SOURCE_SHA,'source_proof_commit':'ca8edeeacedf37d7ae98b29b2ae4cee9820677ea','helpers_sha256':HELPERS_SHA,
 'sha256_fonte_adaptada':digest(f['story.js']),'sha256_brief_canonica':digest(f['brief.json']),'config_sha256':digest(f['config.json']),
 'sha256_envelope_canonico':digest(f['request.json']),'context_sha256':digest(f['context.js']),'parametros_normalizados':{'perfil':p['perfil']},'stage_hashes':{k:digest(v) for k,v in f.items()},'source_pin':'abb8f8b0849714fe220bf7a8c49b4e00b6e96079',
 'layout':[720,1280],'fps':60,'frames':FRAMES,'planos':shots,'render_interval':{'start_frame':0,'frames':FRAMES,'shot_id':None} if x['operacao']=='render' else None,
 'originalidade':'ASSINATURA_ORDEM_PROPS_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','audio':'mudo','render_executado':False,'master':False}
 return r,f
def check_bundle(r,f,src,helpers):
 fields(f,('request.json','config.json','brief.json','story.js','context.js'))
 x=decode(f['request.json']);expected,files=build(x,src,helpers)
 require(all(r.get(k)==v for k,v in expected.items()) and f==files);return x
def originals(root):
 files=[]
 for n,h in [('scene-original.js',SOURCE_SHA),('helpers.js',HELPERS_SHA)]:
  p=root/REL/n;require(p.is_file() and not p.is_symlink())
  b=p.read_bytes();require(digest(b)==h);files.append(b)
 return tuple(files)
def stage(x,root,out):
 r,f=build(x,*originals(root))
 if x['operacao']!='validar':
  dest=out.parent/'sticker-explainer-stage';dest.mkdir(exist_ok=False)
  for n,b in f.items():(dest/n).write_bytes(b)
 return r
def check_kit(kit,archive,stage,receipt):
 r=json.loads(receipt.read_bytes());require(stage.is_dir() and not stage.is_symlink())
 f={}
 for k in stage.iterdir():require(k.is_file() and not k.is_symlink());f[k.name]=k.read_bytes()
 src,helpers=originals(ROOT)
 x=check_bundle(r,f,src,helpers);require(x['operacao'] in ('check','render'))
 if kit:
  require(type(r.get('git_commit'))is str and re.fullmatch(r'[0-9a-f]{40}',r['git_commit']) and r['git_commit']==os.environ.get('GITHUB_SHA'))
  request=ROOT/'geo/gateway/inbox'/(x['pedido']['id']+'.json')
  require(request.is_file() and not request.is_symlink() and digest(request.read_bytes())==r['request_sha256'])
  edits=receipt.parent/'edicao';require(edits.is_dir() and not edits.is_symlink() and set(r['edicao'])=={z.name for z in edits.iterdir()})
  for name,h in r['edicao'].items():
   require(name in ('peca.json','montagem.json','parecer.json','legendas.json','guia.srt') and (edits/name).is_file() and not (edits/name).is_symlink() and digest((edits/name).read_bytes())==h)
  require(digest(canonical(json.loads((edits/'peca.json').read_bytes())))==r['sha256_peca_canonica'])
 native=verify_pinned_kit(kit,archive,LOCK,PIN,STYLE+'story.js').encode()
 require(extract_helpers(native)==helpers)
 state=[]
 with tempfile.TemporaryDirectory() as td:
  t=Path(td)
  for perfil in PROFILES:
    p={'motor':MOTOR,'tipo':'prova','fps':60,'perfil':perfil}
    _,ff=build({**x,'peca':p,'origem_sha256':digest(canonical(p))},src,helpers)
    for n in ('story.js','brief.json'):(t/n).write_bytes(ff[n])
    q=json.loads(subprocess.check_output(['node',str(ROOT/REL/'check.cjs'),str(t/'story.js'),str(t/'brief.json')],text=True,timeout=45))
    require(q['frames']==576 and q['reverse']==576 and q['intersections']==0 and q['stored']==3 and q['moving']>=300 and q['max_step']<=11 and q['min_bag_bridge']>.1 and q['min_bag_tail']>.1 and q['min_bag_opening']>.5 and q['bag_opening_travel']>50)
    state.append({'perfil':perfil,**q})
 if kit:
  materialize_kit(kit,f['story.js'],f['brief.json'])
  index=kit/'nz/index.html';html=index.read_bytes();a=b'<script src="brief.js"></script>';require(html.count(a)==1 and b'context.js' not in html)
  index.write_bytes(html.replace(a,b'<script src="context.js"></script>\n'+a))
  (kit/'nz/context.js').write_bytes(CONTEXT_JS)
  r['index_sha256']=digest(index.read_bytes());r['brief_js_sha256']=digest((kit/'nz/brief.js').read_bytes())
 q={'samples':576,'boundary_cases':len(state),'cases':state,'config_sha256':r['config_sha256'],'source_sha256':r['sha256_fonte_adaptada'],'origin_sha256':r['origem_sha256_declarado'],'context_sha256':r['context_sha256'],'index_sha256':r.get('index_sha256'),'brief_js_sha256':r.get('brief_js_sha256')}
 r.update(estado='state_checked',kit_lock='PASS',kit_checkout=bool(kit),check_nativo_estados=q,render_executado=False)
 receipt.write_bytes(canonical(r));return q
def main():
 ap=argparse.ArgumentParser();g=ap.add_mutually_exclusive_group(required=True);g.add_argument('--kit',type=Path);g.add_argument('--archive',type=Path);ap.add_argument('--stage',type=Path,required=True);ap.add_argument('--receipt',type=Path,required=True);a=ap.parse_args()
 try:
  checks=check_kit(a.kit,a.archive,a.stage,a.receipt);print(json.dumps(checks))
 except (ValueError,KeyError,TypeError,AttributeError,OSError,subprocess.SubprocessError,zipfile.BadZipFile,StopIteration):print('CHECK BLOQUEADO (sem payload)',file=sys.stderr);raise SystemExit(2)
if __name__=='__main__':main()
