"""Runner-only decoded Aurora reservoir ROI; historical FFmpeg only on free runner."""
import os,sys,json,hashlib,subprocess
from pathlib import Path
def gate(raw):
 if len(raw)!=540*180*320:raise ValueError('Invalid decoded grid')
 rects=[[25,90,44,49],[112,190,44,62]];n=180*320
 crops=[b''.join(raw[i*n+y*180+x:i*n+y*180+x+w] for x,y0,w,h in rects for y in range(y0,y0+h)) for i in range(540)]
 moved=streak=maximum=0;ratios=[]
 for a,b in zip(crops,crops[1:]):
  if a!=b:moved+=1;streak=0
  else:streak+=1;maximum=max(maximum,streak)
 for i in range(0,540-30,18):ratios.append(sum(abs(x-y)>8 for x,y in zip(crops[i],crops[i+30]))/len(crops[i]))
 if moved<450 or maximum>=30 or min(ratios)<=.002:raise ValueError('Reservoir movement QA blocked')
 return {'roi':rects,'pairs':539,'moving_pairs':moved,'max_static_frames':maximum,'lag_ratios':ratios,'min_ratio':min(ratios)}
if __name__=='__main__':
 if not (os.getenv('GITHUB_ACTIONS')=='true' and os.getenv('RUNNER_ENVIRONMENT')=='github-hosted' and os.getenv('RUNNER_OS')=='Linux' and os.getenv('GITHUB_REPOSITORY')=='Nickgames09/nz-animation-render'):raise RuntimeError('Runner only')
 p=Path('out/review.mp4');raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-vf','scale=180:320,format=gray','-f','rawvideo','-']);report=gate(raw);report['review_sha256']=hashlib.sha256(p.read_bytes()).hexdigest();Path('out/roi.json').write_text(json.dumps(report,indent=2)+'\n')
