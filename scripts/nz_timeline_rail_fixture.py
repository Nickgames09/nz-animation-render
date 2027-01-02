"""Narrow illustrative pottery timeline on existing Reel gateway."""
import argparse,json,sys,zipfile,subprocess
from pathlib import Path
from nz_bar_race_fixture import (ROOT,PIN,LOCK as BAR_LOCK,SLUG,SHA,OPS,require,fields,unique,const,canonical,digest,stage_data,check_data_kit)
MOTOR='reel-skills-timeline-rail'
SOURCE_SHA='46e1bdf23ddc182ec6148a00f98f2adee1075a7ea89e8b76759714c8d28f666e'
STYLE='styles/data-and-charts/timeline-rail/'
LOCK={k:v for k,v in BAR_LOCK.items() if not k.startswith('styles/')}
LOCK.update({STYLE+'SKILL.md':'cdaa0bcafd7267411896d5da20063c2fe86518dd37890e4ea8d3d790ebc1dcb7',STYLE+'story.js':'faa58833063bb9c72bd770a5ab3f68b9c045b0aa96a3582805eddc6138a2b69a'})
PHASES=[('argila','A argila chega'),('centrar','Centrar no torno'),('modelar','Dar forma ao vaso'),('secar','Secagem ilustrativa'),('queima','Etapa de queima'),('final','O vaso pronto')]
FINISH={'terracota':'#d4865b','azul':'#6f9cbf','verde':'#6d9f85'}
def decode(raw,stem=None):
 require(type(raw)is bytes and len(raw)<=8192)
 x=json.loads(raw,object_pairs_hook=unique,parse_constant=const)
 fields(x,('schema','destino','operacao','pedido','peca','origem_sha256'))
 require(type(x['schema'])is int and x['schema']==2 and x['destino']=='github-public-review' and x['operacao'] in OPS)
 r,p=x['pedido'],x['peca'];fields(r,('schema','id','motor','peca','modo'))
 require(type(r['schema'])is int and r['schema']==1 and r['motor']==MOTOR and r['modo']=='prova')
 require(all(type(r[k])is str and SLUG.fullmatch(r[k]) and r[k]!='ambas' for k in ('id','peca')))
 if stem is not None:require(stem==r['id'])
 fields(p,('motor','tipo','fps','tema','duracoes_frames','acabamento'))
 require(p['motor']==MOTOR and p['tipo']=='prova' and type(p['fps'])is int and p['fps']==60 and p['tema']=='ceramica-ilustrativa' and p['acabamento'] in FINISH)
 v=p['duracoes_frames'];require(type(v)is list and len(v)==6 and all(type(n)is int and 72<=n<=120 for n in v) and sum(v)==576)
 h=x['origem_sha256'];require(type(h)is str and SHA.fullmatch(h) and h==digest(canonical(p)))
 return x
def plan(x):
 p=x['peca'];beats=[];shots=[];start=0
 for (id,line),frames in zip(PHASES,p['duracoes_frames']):
  words=line.split();seconds=frames/60
  beats.append(dict(id=id,line=line,seconds=seconds,fundo='ceramica',words=[dict(word=w,key=j==len(words)-1,start=start/60+j*.48*seconds/len(words),end=start/60+(j+1)*.48*seconds/len(words)) for j,w in enumerate(words)]))
  shots.append(dict(id=id,start_frame=start,frames=frames));start+=frames
 return dict(id='nz',title='Da argila ao vaso',size=[720,1280],fps=60,beats=beats,dataset={'frames':p['duracoes_frames'],'finish':FINISH[p['acabamento']]}),shots
def compile_source(src):
 old='function stage(t){const i=Math.min(5,Math.floor(Math.max(0,t)/1.6)),u=clamp((t-i*1.6)/1.6),p=i+(i<5?smooth(clamp((u-.72)/.28)):0);return {i,u,pos:p};}'
 new='const FRAMES=RS.story.dataset.frames,START=FRAMES.reduce((a,n)=>[...a,a.at(-1)+n],[0]),FINISH=RS.story.dataset.finish;\nfunction phase(t,i){return clamp((t*60-START[i])/FRAMES[i]);}\nfunction stage(t){const f=Math.round(Math.max(0,t)*60*1e9)/1e9,i=Math.max(0,Math.min(5,START.findIndex((s,j)=>j>0&&f<s)-1)),u=phase(t,i),p=i+(i<5?smooth(clamp((u-.72)/.28)):0);return {i,u,pos:p};}'
 # End-of-timeline guard even if native renderer probes exactly duration.
 new=new.replace('Math.max(0,t)*60*1e9','Math.min(575,Math.max(0,t)*60)*1e9')
 changes=[(old,new),('p:clamp((k.t-n*1.6)/1.6)','p:phase(k.t,n)'),("pot(g,p.x,p.base,p.w,p.h,1,'#d4865b',p.angle)","pot(g,p.x,p.base,p.w,p.h,1,FINISH,p.angle)"),('artPose,pic,VOLUME};','artPose,pic,VOLUME,FRAMES,START,FINISH,phase};')]
 for a,b in changes:require(src.count(a)==1);src=src.replace(a,b)
 return src
def stage(x,root,out):
 return stage_data(x,root,out,'engines/reel/timeline-rail-gateway/scene-original.js',SOURCE_SHA,compile_source,plan,'timeline-rail-stage','timeline_ready')
def check_kit(kit,archive,stage,receipt):
 return check_data_kit(kit,archive,stage,receipt,MOTOR,LOCK,STYLE+'story.js',('rail',),'engines/reel/timeline-rail-gateway/check.cjs','timeline_ready')
def main():
 ap=argparse.ArgumentParser();g=ap.add_mutually_exclusive_group(required=True);g.add_argument('--kit',type=Path);g.add_argument('--archive',type=Path)
 ap.add_argument('--stage',type=Path,required=True);ap.add_argument('--receipt',type=Path,required=True);a=ap.parse_args()
 try:checks=check_kit(a.kit,a.archive,a.stage,a.receipt);print(json.dumps(checks))
 except (ValueError,TypeError,KeyError,AttributeError,RecursionError,OSError,zipfile.BadZipFile,subprocess.CalledProcessError,subprocess.TimeoutExpired,StopIteration):
  print('CHECK BLOQUEADO (sem payload)',file=sys.stderr);raise SystemExit(2)
if __name__=='__main__':main()
