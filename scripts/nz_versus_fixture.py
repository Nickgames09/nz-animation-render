"""Narrow fictional wheel comparison, existing Reel geometry and shared gateway."""
import argparse,json,sys,zipfile,subprocess
from pathlib import Path
from nz_bar_race_fixture import (ROOT,PIN,LOCK as BAR_LOCK,SLUG,SHA,OPS,require,fields,unique,const,canonical,digest,stage_data,check_data_kit)
MOTOR='reel-skills-versus'
SOURCE_SHA='a429baaf6b6b1c45020627632f04d98add049ffa87c39cfae96a3e0e959884ad'
STYLE='styles/data-and-charts/versus/'
LOCK={k:v for k,v in BAR_LOCK.items() if not k.startswith('styles/')}
LOCK.update({STYLE+'SKILL.md':'8042d6d02302f66c3178fe3e10779afa55b39df3ef1823aeaf01f81497c4d41c',STYLE+'story.js':'e1ffe35a89f59584f9ddcbefd5d77b184e91aaee9a52655f6182865020d3b987'})
PHASES=[('inicio','Duas rodas ilustrativas'),('menor','Roda de menor raio'),('maior','Roda de maior raio'),('distancia','A distância é igual'),('comparar','Compare as voltas'),('resultado','Resultado da simulação')]
def decode(raw,stem=None):
 require(type(raw)is bytes and len(raw)<=8192)
 x=json.loads(raw,object_pairs_hook=unique,parse_constant=const);fields(x,('schema','destino','operacao','pedido','peca','origem_sha256'))
 require(type(x['schema'])is int and x['schema']==2 and x['destino']=='github-public-review' and x['operacao'] in OPS)
 r,p=x['pedido'],x['peca'];fields(r,('schema','id','motor','peca','modo'))
 require(type(r['schema'])is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova')
 require(all(type(r[k])is str and SLUG.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 if stem is not None:require(stem==r['id'])
 fields(p,('motor','tipo','fps','tema','raios','voltas_maior'))
 require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps'])is int and p['fps']==60 and p['tema']=='rodas-ilustrativas')
 v=p['raios'];require(type(v)is list and len(v)==2 and all(type(n)is int for n in v) and v[0] in (60,72,84) and v[1] in (96,108,120))
 n=p['voltas_maior'];require(type(n)is int and n in (1,2) and n*v[1]<=4*v[0])
 h=x['origem_sha256'];require(type(h)is str and SHA.fullmatch(h) and h==digest(canonical(p)))
 return x
def plan(x):
 p=x['peca'];beats=[];shots=[]
 for i,(id,line) in enumerate(PHASES):
  words=line.split();beats.append(dict(id=id,line=line,seconds=1.6,fundo='split',words=[dict(word=w,key=j==len(words)-1,start=i*1.6+j*.48*1.6/len(words),end=i*1.6+(j+1)*.48*1.6/len(words)) for j,w in enumerate(words)]))
  shots.append(dict(id=id,start_frame=i*96,frames=96))
 return dict(id='nz',title='Mesma distância',size=[720,1280],fps=60,beats=beats,dataset={'radius':p['raios'],'turns':p['voltas_maior']}),shots
def compile_source(src):
 old='R=[60,120],CX=[185,538],GROUND=721,END=575/60,FINAL=4*Math.PI*R[1]'
 require(src.count(old)==1)
 return src.replace(old,'R=RS.story.dataset.radius,CX=[185,538],GROUND=721,END=575/60,FINAL=2*Math.PI*R[1]*RS.story.dataset.turns')
def stage(x,root,out):
 return stage_data(x,root,out,'engines/reel/versus-gateway/scene-original.js',SOURCE_SHA,compile_source,plan,'versus-stage','versus_ready')
def check_kit(kit,archive,stage,receipt):
 return check_data_kit(kit,archive,stage,receipt,MOTOR,LOCK,STYLE+'story.js',('CUT','half','head','floor'),'engines/reel/versus-gateway/check.cjs','versus_ready')
def main():
 ap=argparse.ArgumentParser();g=ap.add_mutually_exclusive_group(required=True);g.add_argument('--kit',type=Path);g.add_argument('--archive',type=Path)
 ap.add_argument('--stage',type=Path,required=True);ap.add_argument('--receipt',type=Path,required=True);a=ap.parse_args()
 try:checks=check_kit(a.kit,a.archive,a.stage,a.receipt);print(json.dumps(checks))
 except (ValueError,TypeError,KeyError,AttributeError,RecursionError,OSError,zipfile.BadZipFile,subprocess.CalledProcessError,subprocess.TimeoutExpired,StopIteration):
  print('CHECK BLOQUEADO (sem payload)',file=sys.stderr);raise SystemExit(2)
if __name__=='__main__':main()
