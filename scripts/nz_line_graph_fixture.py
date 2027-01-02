"""Narrow synthetic Line Graph route on shared tested Reel gateway."""
import argparse,json,sys,zipfile,subprocess
from pathlib import Path
from nz_bar_race_fixture import (ROOT,PIN,LOCK as BAR_LOCK,SLUG,SHA,OPS,require,fields,unique,const,canonical,digest,stage_data,check_data_kit)
MOTOR='reel-skills-line-graph'
SOURCE_SHA='1b527b589f703065431311dd00dc49af278891800fdc6b7dc59cc105ed91cb7b'
STYLE='styles/data-and-charts/line-graph/'
LOCK={k:v for k,v in BAR_LOCK.items() if not k.startswith('styles/')}
LOCK.update({STYLE+'SKILL.md':'bdd72a81504166d828f34ca3e81cda1900ef6bb8ba182636359c1f59fed2c201',STYLE+'story.js':'3aea73889555aa2dbe3d445af622ec3c6dba5edbd49a261b43265152f3423a27'})
PHASES=[('madrugada','Duas curvas fictícias'),('amanhecer','O cursor avança'),('manha','Compare as curvas'),('pico','Leia os valores'),('tarde','Observe as mudanças'),('noite','Simulação concluída')]
def decode(raw,stem=None):
 require(type(raw)is bytes and len(raw)<=8192)
 x=json.loads(raw,object_pairs_hook=unique,parse_constant=const)
 fields(x,('schema','destino','operacao','pedido','peca','origem_sha256'))
 require(type(x['schema']) is int and x['schema']==2 and x['destino']=='github-public-review' and x['operacao'] in OPS)
 r,p=x['pedido'],x['peca'];fields(r,('schema','id','motor','peca','modo'))
 require(type(r['schema']) is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova')
 require(all(type(r[k])is str and SLUG.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 if stem is not None:require(stem==r['id'])
 fields(p,('motor','tipo','fps','tema','curvas'))
 require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps'])is int and p['fps']==60 and p['tema']=='temperaturas-ficticias')
 fields(p['curvas'],('A','B'))
 for v in p['curvas'].values():
  require(type(v)is list and len(v)==9 and all(type(n)is int and 0<=n<=40 for n in v))
  require(max(v)-min(v)>=3)
 require(p['curvas']['A']!=p['curvas']['B'])
 h=x['origem_sha256'];require(type(h)is str and SHA.fullmatch(h) and h==digest(canonical(p)))
 return x
def plan(x):
 p=x['peca'];beats=[];shots=[]
 for i,(id,line) in enumerate(PHASES):
  words=line.split()
  beats.append(dict(id=id,line=line,seconds=1.6,fundo='grafico-escuro',words=[dict(word=w,key=j==len(words)-1,start=i*1.6+j*.48*1.6/len(words),end=i*1.6+(j+1)*.48*1.6/len(words)) for j,w in enumerate(words)]))
  shots.append(dict(id=id,start_frame=i*96,frames=96))
 return dict(id='nz',title='Um dia em duas curvas',size=[720,1280],fps=60,beats=beats,dataset=p['curvas']),shots
def compile_source(src):
 old='const P=[0,3,6,9,12,15,18,21,24],A=[17,16,15,20,30,35,29,22,18],B=[24,23,22,25,27,28,26,24,22],END=575/60;'
 require(src.count(old)==1)
 return src.replace(old,'const P=[0,3,6,9,12,15,18,21,24],A=RS.story.dataset.A,B=RS.story.dataset.B,END=575/60;')
def stage(x,root,out):
 return stage_data(x,root,out,'engines/reel/line-graph-gateway/scene-original.js',SOURCE_SHA,compile_source,plan,'line-graph-stage','line_ready')
def check_kit(kit,archive,stage,receipt):
 return check_data_kit(kit,archive,stage,receipt,MOTOR,LOCK,STYLE+'story.js',('plot','dot'),'engines/reel/line-graph-gateway/check.cjs','line_ready')
def main():
 ap=argparse.ArgumentParser();g=ap.add_mutually_exclusive_group(required=True);g.add_argument('--kit',type=Path);g.add_argument('--archive',type=Path)
 ap.add_argument('--stage',type=Path,required=True);ap.add_argument('--receipt',type=Path,required=True);a=ap.parse_args()
 try:checks=check_kit(a.kit,a.archive,a.stage,a.receipt);print(json.dumps(checks))
 except (ValueError,TypeError,KeyError,AttributeError,RecursionError,OSError,zipfile.BadZipFile,subprocess.CalledProcessError,subprocess.TimeoutExpired,StopIteration):
  print('CHECK BLOQUEADO (sem payload)',file=sys.stderr);raise SystemExit(2)
if __name__=='__main__':main()
