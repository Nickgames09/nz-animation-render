"""Local, closed Shape Morph candidate; adapts the pinned native Reel geometry."""
import hashlib,json,re
MOTOR='reel-skills-shape-morph';FRAMES=576
SOURCE_SHA='ef1e2b2c008b04ad0c9de30991dbbe8ed971e6ffd1cd496dfbef35bcd994d4fc'
UPSTREAM_SHA='7bff2f9ee3c944e5929137da6d2c2a13d5c78a2c4df502d203c4d16c90660fb6'
TRAILS={
 'vitrais':('losango','hexagono','flor','quadrado'),
 'orbita':('oval','circulo','capsula','hexagono'),
 'oficina':('quadrado','capsula','losango','flor'),
}
PALETTES=('oceano','ambar')
SLUG=re.compile(r'[a-z][a-z0-9_-]{0,45}\Z')
def require(ok):
 if not ok:raise ValueError('Contrato Shape Morph rejeitado')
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
 r,p=x['pedido'],x['peca'];fields(r,('schema','id','motor','peca','modo'));fields(p,('motor','tipo','fps','parametros'))
 require(type(r['schema'])is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova')
 require(all(type(r[k])is str and SLUG.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 if stem is not None:require(stem==r['id'])
 require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps'])is int and p['fps']==60)
 q=p['parametros'];fields(q,('trilha','paleta'))
 require(type(q['trilha'])is str and q['trilha'] in TRAILS and type(q['paleta'])is str and q['paleta'] in PALETTES)
 require(type(x['origem_sha256'])is str and x['origem_sha256']==digest(canonical(p)))
 return x
def signature(x):return tuple(TRAILS[x['peca']['parametros']['trilha']])
def plan(x):
 x=decode(canonical(x));p=x['peca']['parametros'];a,b,c,d=TRAILS[p['trilha']]
 ids=('origem','virada','meio','contorno','chegada','final')
 lines=(f'Começa no {a}',f'Surge outro contorno',f'Agora {b}',f'Segue para {c}',f'Revela {d}', 'Uma forma em movimento')
 beats=[];shots=[]
 for i,(id,line) in enumerate(zip(ids,lines)):
  words=line.split()
  beats.append(dict(id=id,line=line,seconds=1.6,words=[dict(word=w,key=j==len(words)-1,start=i*1.6+j*.48*1.6/len(words),end=i*1.6+(j+1)*.48*1.6/len(words)) for j,w in enumerate(words)]))
  shots.append(dict(id=id,start_frame=i*96,frames=96,texto=line,destaque=len(words)-1))
 return dict(id='nz',title='Geometria em movimento',size=[720,1280],fps=60,beats=beats,morph={**p,'formas':list(TRAILS[p['trilha']])}),shots
def compile_source(src,upstream):
 require(type(src)is bytes and digest(src)==SOURCE_SHA and type(upstream)is bytes and digest(upstream)==UPSTREAM_SHA)
 s=src.decode();native=upstream.decode()
 keep=[]
 for key in ('res','mixS','path','at','draw'):
  lines=[l for l in native.splitlines() if l.startswith('  const '+key+' = ')]
  require(len(lines)==1 and lines[0].endswith(';'));keep.append(lines[0])
 def replace(a,b):
  nonlocal s
  require(s.count(a)==1);s=s.replace(a,b,1)
 def section(start,end,new):
  nonlocal s
  require(s.count(start)==s.count(end)==1 and s.index(start)<s.index(end))
  a,b=s.index(start),s.index(end);s=s[:a]+new+s[b:]
 replace("const ids=['circulo','gota','curva','folha','asas','voo'];","const ids=['origem','virada','meio','contorno','chegada','final'];")
 section('function init(){','const times=',"""const cfg=RS.story.morph;
const polar=(name)=>Array.from({length:240},(_,i)=>{
 const a=i/240*Math.PI*2-Math.PI/2,c=Math.cos(a),s=Math.sin(a);
 if(name==='circulo')return[2*c,2*s];
 if(name==='oval')return[1.5*c,2.4*s];
 if(name==='capsula')return[2.7*c,1.25*s];
 if(name==='quadrado')return[2*Math.sign(c)*Math.abs(c)**.5,2*Math.sign(s)*Math.abs(s)**.5];
 if(name==='losango') {const r=2.45/(Math.abs(c)+Math.abs(s));return[r*c,r*s];}
 if(name==='hexagono'){const phi=((a+Math.PI/2)%(Math.PI/3))-Math.PI/6,r=2.25*Math.cos(Math.PI/6)/Math.cos(phi);return[r*c,r*s];}
 if(name==='flor'){const r=2*(1+.19*Math.cos(5*(a+Math.PI/2)));return[r*c,r*s];}
 throw Error('Forma nao permitida');
});
function init(){for(const name of cfg.formas)shapes.push(centered(res(polar(name))));}
""")
 section('const times=','function stage(', """const times=[[.1,2.5],[2.55,5.15],[5.2,8.0]],colors=cfg.paleta==='ambar'?['#ffd68a','#f5b34f','#e1e39a','#ffb49b']:['#83e5f4','#78bddc','#b3ecc8','#ccddff'],bg=cfg.paleta==='ambar'?[['#2f1c27','#774935'],['#322021','#68402f'],['#3d3023','#776331'],['#41272e','#86484d']]:[['#162d55','#245b7a'],['#12365d','#1d7490'],['#134a45','#247968'],['#342b60','#7b528d']];
""")
 section('function tune(t){','function frame(g,k){',"""function tune(t){
 const v=stage(t),p=centered(mixS(shapes[v.a],shapes[v.b],v.q));
 const phase=t/9.6*Math.PI*2, x=360+88*Math.cos(phase+.8),y=552+108*Math.sin(phase+.8);
 const rot=.22*Math.sin(phase+.2)+.09*t,scale=76+8*Math.sin(phase);
 return{p,x,y,rot,s:scale,col:RS.mix(colors[v.a],colors[v.b],v.q),bg0:RS.mix(bg[v.a][0],bg[v.b][0],v.q),bg1:RS.mix(bg[v.a][1],bg[v.b][1],v.q),leaf:0,bird:0,fly:0};
}
""")
 replace("const marks=['FORMA','GOTA','CURVA','FOLHA','ASAS','VOO'];let z=0;const lengths=[1.5,1.6,1.6,1.6,1.6,1.7];","const marks=['INICIO',cfg.formas[0],cfg.formas[1],cfg.formas[2],cfg.formas[3],'FINAL'];let z=0;const lengths=[1.6,1.6,1.6,1.6,1.6,1.6];")
 replace("UMA METAMORFOSE GRÁFICA","GEOMETRIA EM MOVIMENTO")
 replace("if(globalThis.NZ_MORPH_TEST)globalThis.NZ_MORPH_TEST={shapes,tune,signedArea,TA};","globalThis.nzMorphState=tune; if(globalThis.NZ_MORPH_TEST)globalThis.NZ_MORPH_TEST={shapes,tune,signedArea,TA};")
 code="(() => {\n"+'\n'.join(keep)+"\n"+s+"\n})();\n"
 require(code.count('RS.define(')==1 and 'rocket' not in code.lower() and 'telemetry' not in code.lower())
 return code.encode()

# Materialize the reviewed original runtime only after exact pin/allowlist checks.
CONTEXT_JS=b'''(function preferReadbackContexts(){
 const native=HTMLCanvasElement.prototype.getContext;
 const seen=new WeakSet();window.__morphReadbackContexts=0;
 HTMLCanvasElement.prototype.getContext=function(type,options){
  const result=native.call(this,type,type==='2d'?{...(options||{}),willReadFrequently:true}:options);
  if(type==='2d'&&result&&!seen.has(result)){seen.add(result);window.__morphReadbackContexts++;}
  return result;
 };
})();\n'''
def build(x,src,upstream):
 x=decode(canonical(x));brief,shots=plan(x);p=x['peca']
 f={'request.json':canonical(x),'config.json':canonical(p['parametros']),'brief.json':canonical(brief),'story.js':compile_source(src,upstream),'context.js':CONTEXT_JS}
 r={**x['pedido'],'envelope_schema':2,'operacao':x['operacao'],'estado':'shape_morph_ready' if x['operacao']!='validar' else 'validated',
 'sha256_peca_canonica':digest(canonical(p)),'origem_sha256_declarado':x['origem_sha256'],'sha256_fonte_historica':SOURCE_SHA,
 'sha256_fonte_adaptada':digest(f['story.js']),'sha256_brief_canonica':digest(f['brief.json']),'config_sha256':digest(f['config.json']),
 'sha256_envelope_canonico':digest(f['request.json']),'context_sha256':digest(f['context.js']),'parametros_normalizados':p['parametros'],'stage_hashes':{k:digest(v) for k,v in f.items()},'source_pin':'abb8f8b0849714fe220bf7a8c49b4e00b6e96079',
 'layout':[720,1280],'fps':60,'frames':FRAMES,'planos':shots,'render_interval':{'start_frame':0,'frames':FRAMES,'shot_id':None} if x['operacao']=='render' else None,
 'originalidade':'ASSINATURA_CONTORNO_QA_HUMANO_PENDENTE','publicacao':False,'qa_artistico':'PENDENTE','audio':'mudo','render_executado':False,'master':False}
 return r,f
def check_bundle(r,f,src,upstream):
 x=decode(f['request.json']);expected,files=build(x,src,upstream)
 require(r==expected and f==files);return x
