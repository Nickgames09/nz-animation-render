"""Restricted visual drawing-program comparison. No user code, only bounded numeric values and palette."""
import argparse,json,sys,zipfile,subprocess,re
from pathlib import Path
from nz_bar_race_fixture import (ROOT,PIN,LOCK as BAR_LOCK,SLUG,SHA,OPS,require,fields,unique,const,canonical,digest,stage_data,check_data_kit)
MOTOR='reel-skills-code-live-split'
SOURCE_SHA='cd2822c0c876121fa9f241ae42534bb58368e7c33c59a0046edc6129187150a8'
STYLE='styles/pixel-dot-ascii/code-live-split/'
LOCK={k:v for k,v in BAR_LOCK.items() if not k.startswith('styles/')}
LOCK.update({STYLE+'SKILL.md':'5a7cf0863779b419058aa9783c5a31d1d7ff1396a3c192cb6f82cc6fd04b923f',STYLE+'story.js':'c935ceb95b0088a99bc14f4a5f6194ed5d56297dfe88ecb6d05fafb5d1f45b91'})
PHASES=[('pontos','Defina os pontos'),('raio','Ajuste o raio'),('aneis','Forme três anéis'),('ligar','Conecte os pontos'),('girar','Gire o desenho'),('cor','Escolha a cor')]
PALETTES=('mint','sky','rose')
def decode(raw,stem=None):
 require(type(raw)is bytes and len(raw)<=8192)
 x=json.loads(raw,object_pairs_hook=unique,parse_constant=const);fields(x,('schema','destino','operacao','pedido','peca','origem_sha256'))
 require(type(x['schema'])is int and x['schema']==2 and x['destino']=='github-public-review' and x['operacao'] in OPS)
 r,p=x['pedido'],x['peca'];fields(r,('schema','id','motor','peca','modo'))
 require(type(r['schema'])is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova')
 require(all(type(r[k])is str and SLUG.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 if stem is not None:require(stem==r['id'])
 fields(p,('motor','tipo','fps','tema','parametros','paleta'))
 require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps'])is int and p['fps']==60 and p['tema']=='desenho-restrito' and p['paleta'] in PALETTES)
 v=p['parametros'];require(type(v)is list and len(v)==2 and all(type(n)is int for n in v) and v[0] in (5,6) and v[1] in (144,150,156))
 h=x['origem_sha256'];require(type(h)is str and SHA.fullmatch(h) and h==digest(canonical(p)))
 return x
def plan(x):
 p=x['peca'];beats=[];shots=[]
 for i,(id,line) in enumerate(PHASES):
  words=line.split();beats.append(dict(id=id,line=line,seconds=1.6,fundo='drawing',words=[dict(word=w,key=j==len(words)-1,start=i*1.6+j*.48*1.6/len(words),end=i*1.6+(j+1)*.48*1.6/len(words)) for j,w in enumerate(words)]))
  shots.append(dict(id=id,start_frame=i*96,frames=96))
 return dict(id='nz',title='Código vira desenho',size=[720,1280],fps=60,beats=beats,dataset={'params':p['parametros'],'palette':p['paleta']}),shots
def compile_source(src):
 old='const CODE=[\'dots(6);\',\'ring(150);\',\'copies(3);\',\'join();\',\'spin(t);\',\'color("mint");\'];'
 new="""const D=RS.story.dataset,COLORS=Object.freeze({mint:'#67e8a8',sky:'#7fcfff',rose:'#ff89bb'});
if(!Array.isArray(D.params)||D.params.length!==2||![5,6].includes(D.params[0])||![144,150,156].includes(D.params[1])||!Object.hasOwn(COLORS,D.palette))throw Error('Dados fora do perfil');
const OPS=Object.freeze([{op:'dots',value:D.params[0]},{op:'ring',value:D.params[1]},{op:'copies',value:3},{op:'join'},{op:'spin'},{op:'color',value:D.palette}].map(Object.freeze));
const CODE=Object.freeze(['dots('+D.params[0]+');','ring('+D.params[1]+');','copies(3);','join();','spin(t);','color("'+D.palette+'");']);"""
 require(src.count(old)==1);src=src.replace(old,new)
 a=src.index('function command(s){');b=src.index('function typing(t)',a)
 src=src[:a]+"function command(s){const i=CODE.indexOf(s);if(i<0)throw Error('Comando fora da DSL');return OPS[i];}\n"+src[b:]
 old="RS.mix('#ffb454','#67e8a8',S.mint)";require(src.count(old)==1);src=src.replace(old,"RS.mix('#ffb454',COLORS[D.palette],S.mint)")
 require(not re.search(r'\beval\s*\(|\bnew\s+Function\b|\bFunction\s*\(|\bfetch\s*\(|\bimport\s*\(',src))
 return src
def stage(x,root,out):
 return stage_data(x,root,out,'engines/reel/code-live-split-gateway/scene-original.js',SOURCE_SHA,compile_source,plan,'code-live-stage','code_live_ready')
def check_kit(kit,archive,stage,receipt):
 # Tokenizer was safely adapted historically; exact recovered source SHA + full native file lock, no demo execution.
 return check_data_kit(kit,archive,stage,receipt,MOTOR,LOCK,STYLE+'story.js',(),'engines/reel/code-live-split-gateway/check.cjs','code_live_ready')
def main():
 ap=argparse.ArgumentParser();g=ap.add_mutually_exclusive_group(required=True);g.add_argument('--kit',type=Path);g.add_argument('--archive',type=Path)
 ap.add_argument('--stage',type=Path,required=True);ap.add_argument('--receipt',type=Path,required=True);a=ap.parse_args()
 try:checks=check_kit(a.kit,a.archive,a.stage,a.receipt);print(json.dumps(checks))
 except (ValueError,TypeError,KeyError,AttributeError,RecursionError,OSError,zipfile.BadZipFile,subprocess.CalledProcessError,subprocess.TimeoutExpired,StopIteration):
  print('CHECK BLOQUEADO (sem payload)',file=sys.stderr);raise SystemExit(2)
if __name__=='__main__':main()
