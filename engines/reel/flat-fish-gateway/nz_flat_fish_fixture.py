"""Closed native Reel Flat Vector flying-fish library candidate.
Reuses the exact NZ fish geometry and palette; original historical story omitted.
"""
import hashlib,json,re
MOTOR='reel-skills-flat-vector';FRAMES=576
SOURCE_SHA='394b3de5e9a62c794c1484a818e66512d69dadb4ff262ba41f1eb7bcfcd809ac'
UPSTREAM_SHA='33cd34be452cf855bfa45bde773d42fa779ca1f1b207f78871274050d4b7eef2'
SOURCE_BLOB='6e552776643064a5c053fbab5deba23b3edd1214'
PIN='abb8f8b0849714fe220bf7a8c49b4e00b6e96079'
TRACKS=('ondas','arco','descida')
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
def compile_source(src,up):
 require(type(src)is bytes and digest(src)==SOURCE_SHA and type(up)is bytes and digest(up)==UPSTREAM_SHA)
 s=src.decode();n=up.decode();keep=[]
 # Only native generic helpers; no source example story or rocket.
 for k in ('const { seg,','const pill =','const tri ='):
  ls=[l for l in n.splitlines() if l.lstrip().startswith(k)]
  require(len(ls)==1 and ls[0].endswith(';'));keep.append(ls[0])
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
def build(x,src,up):
 x=decode(canonical(x));brief,shots=plan(x);p=x['peca']
 files={'request.json':canonical(x),'config.json':canonical(p['parametros']),'brief.json':canonical(brief),'story.js':compile_source(src,up)}
 r={**x['pedido'],'operacao':x['operacao'],'envelope_schema':2,'estado':'flat_fish_ready' if x['operacao']!='validar' else 'validated',
 'sha256_fonte_historica':SOURCE_SHA,'sha256_fonte_adaptada':digest(files['story.js']),'sha256_brief_canonica':digest(files['brief.json']),
 'sha256_peca_canonica':digest(canonical(p)),'origem_sha256_declarado':x['origem_sha256'],'config_sha256':digest(files['config.json']),
 'sha256_envelope_canonico':digest(files['request.json']),'stage_hashes':{k:digest(v) for k,v in files.items()},'source_pin':PIN,'source_blob':SOURCE_BLOB,
 'parametros_normalizados':p['parametros'],'layout':[720,1280],'fps':60,'frames':FRAMES,'planos':shots,
 'render_interval':{'start_frame':0,'frames':FRAMES,'shot_id':None} if x['operacao']=='render' else None,
 'originalidade':'ASSINATURA_TRAJETO_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','audio':'mudo','render_executado':False,'master':False}
 return r,files
def check_bundle(r,f,src,up):
 x=decode(f['request.json']);rr,ff=build(x,src,up);require(rr==r and ff==f);return x
