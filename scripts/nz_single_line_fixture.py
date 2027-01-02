"""Single Line Art: two original bounded continuous drawings, native retained pen/camera/clock."""
import argparse,hashlib,json,re,math,shutil,subprocess,tempfile,zipfile,sys
from pathlib import Path
MOTOR='reel-skills-single-line-art';STAGE='single-line-stage';READY='single_line_ready';FRAMES=576;FPS=60
PIN='abb8f8b0849714fe220bf7a8c49b4e00b6e96079';PROOF='4359464006b309e90aaf1013a3a9fb5ceda3c34f'
SOURCE_SHA='839b165043dbde94735e1db3124786fc910f13ddda8463fc213208931dc769fd';SOURCE_BLOB='517144a7a31b476ea950635d9a93cd50a02c1fdd'
UPSTREAM_SHA='92c4c234c93630a5a809d50cd0ba66312a560806274fd904ebbd0c53258530ce';HELPERS_SHA='1001c2ad498261cea7c8d15c824aabf920470ee5f497d6296e8884ea5cf79dc5'
TEST_ORIGINAL_SHA='2be3f5ba7deb1fbe21e769f849b02729dc90cfe2a84a4f29ad17958f50ea8ec2'
ROOT=Path(__file__).resolve().parents[1];REL=Path('engines/reel/single-line-gateway')
STYLE='styles/paper-and-print/single-line-art/'
LOCK={
 'LICENSE':'a7764df1f7d4e22ce497624051b3ab9f9b6defc166291052d10b3d41cfee4c79',
 'template/index.html':'30cf2d3b5296e4b50f625f50b415def3bedf83381b5dede7e386040a29614b70',
 'kit/story-kit.js':'c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71',
 'kit/word-captions.js':'c335fd6175b3236d1d0129b56a8f9c88aaf7df2b3de37cbdfb71140ae4e05bec',
 'kit/pixel-font.js':'c99b85e8fcd6e001b01c8a22a8d79c33778536956c619cbfb37986b293010eea',
 'scripts/render-video.mjs':'81627e26eff9e7ef520e697972cebd5eddaf25e323ac15edadbd15b9ea7cf428',
 'scripts/lib/chrome.mjs':'1a991aa33fe04c5dd834ea37033482755e1e1cb42b648a85009799e8c52eb5be',
 'scripts/lib/encode.mjs':'ec4b46cf30b5178ac518113e18259dce541cef704bcad6ed03fbb7bf56ce5c33',
 'scripts/lib/sfx.mjs':'58c73101537cb130483105c2218c42501cc5554cce03325e357f68237a8656bf',
 STYLE+'SKILL.md':'0ef4dd3adf25816c82ac0e7c36ffa4daa815de7d40cf7dfcdd81e054fed7f897',STYLE+'story.js':UPSTREAM_SHA}
PRESETS={
 'mar':{'title':'UM TRAÇO DO MAR','labels':('Uma curva nasce','Surge uma vela','A torre aparece','Um peixe surge','A concha enrola','A onda continua')},
 'atelie':{'title':'TRAMA EM UM TRAÇO','labels':('A fita começa','O fio enrola','A agulha surge','O botão aparece','Uma folha curva','O laço aparece')}}
IDS=('entrada','curva','figura','detalhe','espiral','saida')
SLUG=re.compile(r'[a-z][a-z0-9_-]{0,45}\Z');HEX=re.compile(r'[0-9a-f]{64}\Z')
META={'git_commit','request_sha256','history_entries','invalid_history_entries','edicao'}
def require(ok,msg='Single line contract rejected'):
 if not ok:raise ValueError(msg)
def canonical(x):
 return (json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n').encode()
def digest(b):return hashlib.sha256(b).hexdigest()
def fields(x,k):require(type(x)is dict and set(x)==set(k))
def unique(pairs):
 d={}
 for k,v in pairs:require(k not in d,'Duplicate key');d[k]=v
 return d
def strict(b):
 try:return json.loads(b,object_pairs_hook=unique,parse_constant=lambda _:require(False))
 except (UnicodeError,RecursionError,TypeError) as e:raise ValueError('Invalid JSON') from e
def decode(raw,stem=None):
 require(type(raw)is bytes and 0<len(raw)<=8192)
 x=strict(raw);fields(x,('schema','destino','operacao','pedido','peca','origem_sha256'))
 require(type(x['schema'])is int and x['schema']==2 and x['destino']=='github-public-review' and type(x['operacao'])is str and x['operacao'] in ('validar','check','render'))
 r,p=x['pedido'],x['peca'];fields(r,('schema','id','motor','peca','modo'));fields(p,('motor','tipo','fps','tema','preset'))
 require(type(r['schema'])is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova')
 require(all(type(r[k])is str and SLUG.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 if stem is not None:require(stem==r['id'])
 require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps'])is int and p['fps']==FPS and p['tema']=='traco-continuo' and type(p['preset'])is str and p['preset'] in PRESETS)
 require(type(x['origem_sha256'])is str and x['origem_sha256']==digest(canonical(p)))
 return x
def signature(x):
 return (decode(canonical(x))['peca']['preset'],)
def plan(x):
 x=decode(canonical(x));p=x['peca'];cfg=PRESETS[p['preset']];shots=[];beats=[]
 for i,(id,text) in enumerate(zip(IDS,cfg['labels'])):
  words=text.split();t=i*1.6
  marks=[dict(word=w,key=j==len(words)-1,start=t+.53*1.6*j/len(words),end=t+.53*1.6*(j+1)/len(words)) for j,w in enumerate(words)]
  if i==0:marks=[dict(word=w,key=j==len(words)-1,start=0,end=.85) for j,w in enumerate(words)]
  beats.append(dict(id=id,line=text,seconds=1.6,words=marks,fundo='traco-escuro'))
  shots.append(dict(id=id,start_frame=i*96,frames=96,texto=text,destaque=len(words)-1))
 return dict(id='nz',title=cfg['title'],size=[720,1280],fps=60,beats=beats,singleLine={'preset':p['preset']}),shots
def extract_helpers(src):
 require(type(src)is bytes and digest(src)==UPSTREAM_SHA);keep=[]
 for key in ('{ seg, lerp, clamp, text, E, disc }','pen'):
  matched=[l for l in src.decode().splitlines() if l.startswith('  const '+key+' = ')];require(len(matched)==1 and matched[0].endswith(';'))
  line=matched[0]
  if key.startswith('{ seg,'):line=line.replace('"Segoe UI Light", "Segoe UI", sans-serif','"Noto Sans", Arial, sans-serif')
  keep.append(line)
 b='\n'.join(keep).encode();require(digest(b)==HELPERS_SHA);return b
def once(s,a,b):require(s.count(a)==1,'Source anchor mismatch');return s.replace(a,b,1)
# Two closed hand-authored continuous paths. No caller points or code.
INIT=r"""function initMar(){
 push([-85,744],[-10,744]);bez([40,710],[78,780],[112,740]);bez([140,700],[167,695],[175,734]);push([220,744]);end();
 // Connected boat hull, deck, mast and triangular sail.
 push([260,744],[290,690],[365,690],[385,610],[385,480],[520,650],[385,650],[385,690],[550,690],[625,744],[672,744]);end();
 // Tall lighthouse: shaft, lantern room and cap, one trail from shore to shore.
 push([704,744],[740,744],[755,576],[735,576],[735,534],[770,534],[770,500],[820,448],[870,500],[870,534],[905,534],[905,576],[885,576],[900,744],[852,744],[852,668],[805,668],[805,744],[974,744]);end();
 // Tail and rounded fish body with connected outline.
 push([1000,744],[1000,560],[1070,605],[1000,660],[1000,560],[1070,605]);
 bez([1110,545],[1218,537],[1240,605]);bez([1218,674],[1110,665],[1070,605]);push([1210,744]);end();
 // Expanding shell spiral, reached by a gentle sweep from the ground.
 bez([1248,744],[1308,700],[1360,628]);for(let j=1;j<=160;j++){const u=j/160,a=Math.PI/2+3.7*Math.PI*u,r=28+80*u;push([1360+r*Math.cos(a),600+r*Math.sin(a)])}
 bez([1450,647],[1469,715],[1480,744]);end();
 // Curling swell, continuing in the same unbroken stroke.
 bez([1510,740],[1510,600],[1610,510]);bez([1700,426],[1782,488],[1790,566]);bez([1795,626],[1688,640],[1669,573]);bez([1650,520],[1711,508],[1735,550]);bez([1760,616],[1800,703],[1845,744]);push([1960,744]);end();
}
function initAtelie(){
 push([-85,744],[-10,744]);bez([40,670],[85,670],[112,744]);bez([138,818],[172,818],[202,744]);push([220,744]);end();
 // Spool joined to a free ribbon: top, sides and winding contours.
 push([260,744],[300,744],[300,704],[320,704],[338,520],[300,520],[300,478],[580,478],[580,520],[542,520],[560,704],[580,704],[580,744]);
 bez([560,690],[360,690],[332,690]);bez([360,673],[540,673],[560,672]);bez([528,639],[470,667],[420,638]);
 push([622,744],[672,744]);end();
 // A long oblique needle, its eye and tip traced in one pass.
 push([704,744],[727,710],[850,472]);bez([871,430],[914,448],[905,478]);bez([895,507],[871,506],[856,487]);
 bez([844,460],[880,452],[883,475]);push([760,724],[744,744],[974,744]);end();
 // Large round four-hole button, inner stitches intentionally joined.
 push([1000,744],[1113,688]);for(let j=1;j<=96;j++){const a=Math.PI/2+j/96*2*Math.PI;push([1113+98*Math.cos(a),590+98*Math.sin(a)])}
 push([1080,613]);for(const [x,y] of [[1080,613],[1146,613],[1146,567],[1080,567]]){for(let j=0;j<=24;j++){const a=j/24*2*Math.PI;push([x+12*Math.cos(a),y+12*Math.sin(a)])}}push([1113,688],[1210,744]);end();
 // One leaf contour, center vein and flowing stem.
 bez([1250,744],[1258,690],[1300,638]);bez([1230,535],[1320,470],[1428,478]);bez([1455,603],[1390,662],[1300,638]);push([1380,540]);bez([1350,610],[1410,694],[1460,728]);push([1480,744]);end();
 // Bow profile: two ribbon lobes around a knot and flowing tails.
 bez([1510,742],[1540,698],[1625,622]);bez([1560,632],[1480,570],[1530,500]);bez([1572,450],[1620,528],[1650,592]);bez([1682,528],[1730,450],[1770,500]);bez([1820,570],[1740,632],[1674,622]);bez([1740,688],[1760,718],[1845,744]);push([1960,744]);end();
}
function init(){const p=RS.story.singleLine.preset;if(p==='mar')initMar();else if(p==='atelie')initAtelie();else throw Error('Preset rejeitado');}
"""
def compile_source(src,helpers):
 require(type(src)is bytes and digest(src)==SOURCE_SHA and type(helpers)is bytes and digest(helpers)==HELPERS_SHA)
 s=src.decode();a='function init(){';b='function point(q){'
 require(s.count(a)==1 and s.count(b)==1 and s.index(a)<s.index(b))
 s=s[:s.index(a)]+INIT+s[s.index(b):]
 s=once(s,"const ids=['inicio','montanha','casa','arvore','flor','lar'];","const ids=['entrada','curva','figura','detalhe','espiral','saida'];")
 s=once(s,"text(g,'UM TRAÇO, UM LAR',360,135","text(g,RS.story.title,360,135")
 # Preserve low-key charcoal while keeping the full artwork above the TV-range black gate.
 # Exact historical scene remains pinned; no clock, noise, geometry or threshold changes.
 s=once(s,"g.fillStyle='#0b0b0c';g.fillRect(0,0,720,1280);","g.fillStyle='#343438';g.fillRect(0,0,720,1280);")
 s+="\nglobalThis.nzSingleLineState=(t)=>{const q=progress(t),p=point(q),c=camera(t);return{q,p,c,length:pathLen,breaks:breaks.slice(),count:pts.length}};\n"
 result="RS.cues = () => [];\n(() => {\n"+helpers.decode()+"\n"+s+"\n})();\n"
 require(result.count('RS.define(')==1 and 'RS.rocket(' not in result and 'telemetry' not in result.lower())
 return result.encode()
def originals(root):
 root=Path(root);out=[]
 for n,h in [('scene-original.js',SOURCE_SHA),('helpers.js',HELPERS_SHA)]:
  p=root/REL/n;require(p.is_file() and not p.is_symlink());b=p.read_bytes();require(digest(b)==h);out.append(b)
 return tuple(out)
# Same successful approach as the Flat Fish route: native RGB readback contexts.
CONTEXT_JS=b"(function preferReadback(){\n const native=HTMLCanvasElement.prototype.getContext;\n HTMLCanvasElement.prototype.getContext=function(type,options){\n  const result=native.call(this,type,type==='2d'?{...(options||{}),willReadFrequently:true}:options);\n  if(type==='2d'&&!result)throw Error('Native 2D context unavailable');return result;\n };\n})();\n"
def build(x,src,helpers):
 x=decode(canonical(x));brief,shots=plan(x);p=x['peca']
 f={'request.json':canonical(x),'config.json':canonical({'preset':p['preset']}),'brief.json':canonical(brief),'story.js':compile_source(src,helpers),'context.js':CONTEXT_JS}
 r={**x['pedido'],'operacao':x['operacao'],'envelope_schema':2,'estado':READY if x['operacao']!='validar' else 'validated',
    'sha256_fonte_historica':SOURCE_SHA,'sha256_fonte_adaptada':digest(f['story.js']),'sha256_brief_canonica':digest(f['brief.json']),'config_sha256':digest(f['config.json']),
    'sha256_peca_canonica':x['origem_sha256'],'origem_sha256_declarado':x['origem_sha256'],'sha256_envelope_canonico':digest(f['request.json']),'stage_hashes':{k:digest(v) for k,v in f.items()},
    'source_pin':PIN,'source_proof_commit':PROOF,'source_blob':SOURCE_BLOB,'helpers_sha256':HELPERS_SHA,'context_sha256':digest(CONTEXT_JS),'preset':p['preset'],
    'layout':[720,1280],'fps':60,'frames':FRAMES,'planos':shots,'render_interval':{'start_frame':0,'frames':FRAMES,'shot_id':None} if x['operacao']=='render' else None,
    'originalidade':'ASSINATURA_TRAJETO_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','qa_tecnico':'PENDENTE','audio':'mudo','render_executado':False,'master':False}
 return r,f
def stage(x,root,out):
 r,f=build(x,*originals(root))
 if x['operacao']!='validar':
  d=Path(out).parent/STAGE;require(not d.exists() and not d.is_symlink(),'Stage already exists');d.mkdir()
  for n,b in f.items():(d/n).write_bytes(b)
 return r
def verify_stage(d,r,root):
 d=Path(d);require(d.is_dir() and not d.is_symlink());p=d/'request.json';require(p.is_file() and not p.is_symlink() and p.stat().st_size<=8192)
 x=decode(p.read_bytes());expected,f=build(x,*originals(root));require(x['operacao'] in ('check','render'))
 require(type(r)is dict and not(set(r)-set(expected)-META) and all(k in r and canonical(r[k])==canonical(v) for k,v in expected.items()))
 for k in ('git_commit','request_sha256'):
  if k in r:require(type(r[k])is str and re.fullmatch('[0-9a-f]{'+('40' if k=='git_commit' else '64')+'}',r[k]))
 for k in ('history_entries','invalid_history_entries'):
  if k in r:require(type(r[k])is int and r[k]>=0)
 if 'edicao'in r:require(type(r['edicao'])is dict and set(r['edicao'])=={'peca.json','montagem.json','parecer.json','guia.srt','legendas.json'} and all(type(h)is str and HEX.fullmatch(h) for h in r['edicao'].values()))
 require(set(p.name for p in d.iterdir())==set(f))
 for n,b in f.items():p=d/n;require(p.is_file() and not p.is_symlink() and p.stat().st_size==len(b) and p.read_bytes()==b,'Stage changed')
 return expected,f
def run_node(args):
 try:return strict(subprocess.check_output(['node',*map(str,args)],timeout=30))
 except (subprocess.SubprocessError,OSError,json.JSONDecodeError) as e:raise ValueError('Local native state check failed') from e
def local_check(d,r,root):
 rr,_=verify_stage(d,r,root);d=Path(d);q=run_node([Path(root)/REL/'check.cjs',d/'story.js',d/'brief.json'])
 require(q['samples']==q['state_unique']==q['reverse_seeks']==576 and q['pixel_qa'] is False)
 require(q['source_sha256']==rr['sha256_fonte_adaptada'] and q['brief_sha256']==rr['sha256_brief_canonica'] and q['preset']==rr['preset'])
 return q
def historical_check(root):
 root=Path(root);src,helpers=originals(root);p=root/REL/'test-original.cjs';require(digest(p.read_bytes())==TEST_ORIGINAL_SHA)
 with tempfile.TemporaryDirectory() as td:
  d=Path(td);story=d/'story.js';story.write_bytes(b'RS.cues = () => [];\n(() => {\n'+helpers+b'\n'+src+b'\n})();\n')
  old=run_node([p,story])
  oldbrief=d/'brief.json';oldbrief.write_bytes(canonical({'beats':[{'id':i} for i in ('inicio','montanha','casa','arvore','flor','lar')]}))
  check=run_node([root/REL/'check.cjs',story,oldbrief,'historical'])
  require(old['points']==651 and check['points']==651);old['path_sha256']=check['path_sha256']
 return old
def verify_kit_archive(archive):
 p=Path(archive);require(p.is_file() and not p.is_symlink())
 with zipfile.ZipFile(p) as z:
  for n,h in LOCK.items():
   k='source/reel-skills/'+n;require(z.namelist().count(k)==1 and digest(z.read(k))==h,'Source archive pin mismatch')
 return 'PASS'
def verify_kit(kit):
 kit=Path(kit);require(kit.is_dir() and not kit.is_symlink())
 require(subprocess.check_output(['git','-C',str(kit),'rev-parse','HEAD'],text=True).strip()==PIN)
 actual={str(p.relative_to(kit)) for p in kit.rglob('*') if p.is_file() and '.git' not in p.relative_to(kit).parts}
 require(actual==set(LOCK))
 for n,h in LOCK.items():p=kit/n;require(not p.is_symlink() and digest(p.read_bytes())==h)
 return (kit/(STYLE+'story.js')).read_bytes()
def check_kit(kit,archive,stage,receipt):
 r=strict(receipt.read_bytes());rr,f=verify_stage(stage,r,ROOT)
 require(bool(kit)!=bool(archive))
 if kit:up=verify_kit(kit)
 else:
  verify_kit_archive(archive)
  with zipfile.ZipFile(archive) as z:up=z.read('source/reel-skills/'+STYLE+'story.js')
 require(extract_helpers(up)==originals(ROOT)[1])
 q=local_check(stage,r,ROOT);cases=[]
 with tempfile.TemporaryDirectory() as td:
  d=Path(td)
  for preset in PRESETS:
   x=decode(f['request.json']);p={**x['peca'],'preset':preset};x={**x,'peca':p,'origem_sha256':digest(canonical(p))}
   n,files=build(x,*originals(ROOT))
   for name in ('story.js','brief.json'):(d/name).write_bytes(files[name])
   c=run_node([ROOT/REL/'check.cjs',d/'story.js',d/'brief.json']);cases.append(c)
 require(len({c['path_sha256'] for c in cases})==2)
 if kit:
  dst=Path(kit)/'nz';dst.mkdir(exist_ok=False);html=(Path(kit)/'template/index.html').read_bytes();a=b'<script src="brief.js"></script>';require(html.count(a)==1 and b'context.js' not in html)
  html=html.replace(a,b'<script src="context.js"></script>\n'+a);(dst/'index.html').write_bytes(html);shutil.copyfile(Path(kit)/'LICENSE',dst/'LICENSE')
  (dst/'brief.js').write_text('globalThis.STORY = '+json.dumps(strict(f['brief.json']),ensure_ascii=False)+';\n');r['runtime_brief_sha256']=digest((dst/'brief.js').read_bytes());(dst/'story.js').write_bytes(f['story.js']);(dst/'context.js').write_bytes(CONTEXT_JS);r['index_sha256']=digest(html)
 checks={**q,'cases':cases,'boundary_cases':2,'config_sha256':r['config_sha256'],'origin_sha256':r['origem_sha256_declarado'],'context_sha256':r['context_sha256'],'index_sha256':r.get('index_sha256'),'runtime_brief_sha256':r.get('runtime_brief_sha256')}
 r.update(estado='state_checked' if kit else 'state_checked_local',kit_lock='PASS',kit_checkout=bool(kit),check_nativo_estados=checks,render_executado=False)
 receipt.write_bytes(canonical(r));return checks
def native_evidence(r):
 # Validation only; never synthesize or promote receipt from local evidence.
 require(r.get('motor')==MOTOR and r.get('kit_lock')=='PASS' and r.get('kit_checkout') is True)
 q=r.get('check_nativo_estados');b=r.get('check_nativo_browser')
 require(type(q)is dict and type(b)is dict and q.get('boundary_cases')==2 and type(q.get('cases'))is list and len(q['cases'])==2)
 require({c['preset'] for c in q['cases']}==set(PRESETS))
 def num(v):require(type(v) in (int,float) and math.isfinite(v));return v
 def ex(x,k,v):require(type(x.get(k))is type(v) and x[k]==v)
 for c in q['cases']:
  for k,v in [('samples',576),('state_unique',576),('reverse_seeks',576),('breaks_count',6),('pixel_qa',False)]:ex(c,k,v)
  require(0<num(c['maxStep'])<12 and .05<num(c['minStep'])<=c['maxStep'] and 0<num(c['maxCamStep'])<15)
  bounds=c['bounds'];require(type(bounds)is list and len(bounds)==4 and 30<num(bounds[0])<=num(bounds[1])<690 and 160<num(bounds[2])<=num(bounds[3])<900)
  require(type(c['path_sha256'])is str and HEX.fullmatch(c['path_sha256']) and type(c['state_sha256'])is str and HEX.fullmatch(c['state_sha256']))
 require(len({c['path_sha256'] for c in q['cases']})==2)
 selected=next(c for c in q['cases'] if c['preset']==r['preset'])
 require(all(q.get(k)==v for k,v in selected.items()))
 for k,v in [('samples',576),('unique',576),('seek_pass',10),('native_1to1_rgba_seek_exact',10),('scaled_roi_rgba_seek_exact',10),('canvas_readback_context',True),('physical_lag_samples',546)]:ex(b,k,v)
 require(type(b.get('geometry_changed'))is int and 550<=b['geometry_changed']<=575 and .05<num(b['physical_lag_min'])<=255)
 require(type(b['source_frame_list_sha256'])is str and HEX.fullmatch(b['source_frame_list_sha256']))
 require(b.get('chrome_backend') in ('swiftshader','default-angle') and type(b.get('chrome_product'))is str and b['chrome_product'])
 require(abs(num(b['length'])-num(q['length']))<1e-6)
 require(r.get('helpers_sha256')==HELPERS_SHA and r.get('sha256_fonte_historica')==SOURCE_SHA)
 for key,field in [('config_sha256','config_sha256'),('source_sha256','sha256_fonte_adaptada'),('brief_sha256','sha256_brief_canonica'),('origin_sha256','origem_sha256_declarado'),('context_sha256','context_sha256'),('index_sha256','index_sha256'),('runtime_brief_sha256','runtime_brief_sha256')]:
  require(type(r.get(field))is str and HEX.fullmatch(r[field]) and q.get(key)==b.get(key)==r[field])
 require(r['origem_sha256_declarado']==r['sha256_peca_canonica'])
def main():
 p=argparse.ArgumentParser();g=p.add_mutually_exclusive_group(required=True);g.add_argument('--kit',type=Path);g.add_argument('--archive',type=Path);p.add_argument('--stage',type=Path,required=True);p.add_argument('--receipt',type=Path,required=True);a=p.parse_args()
 try:print(json.dumps(check_kit(a.kit,a.archive,a.stage,a.receipt)))
 except (ValueError,KeyError,TypeError,OSError,subprocess.SubprocessError,zipfile.BadZipFile):print('CHECK BLOQUEADO',file=sys.stderr);raise SystemExit(2)
if __name__=='__main__':main()
