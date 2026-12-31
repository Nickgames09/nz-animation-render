"""Restated prior extra ROI gate. Never replace the full-frame original freeze/black gate."""
import argparse,json,subprocess
from pathlib import Path
W,H=360,75;N=W*H;THRESHOLD=1.2
def roi(fps,frames):
 lag=round(fps*.5);step=round(fps*.25);first=round(5.5*fps);last=min(len(frames)-lag-1,round(7.8*fps)-lag-1)
 if last<first:raise ValueError('insufficient ROI windows')
 ix=sorted(set(list(range(first,last+1,max(1,step)))+[last]))
 windows=[{'start':i/fps,'end':(i+lag)/fps,'mae_gray':sum(abs(x-y) for x,y in zip(frames[i],frames[i+lag]))/N} for i in ix]
 return {'fixed_roi_input_px':[0,390,720,150],'threshold_mae_gray':THRESHOLD,'windows':windows,'roi_motion_pass':all(x['mae_gray']>=THRESHOLD for x in windows),'artistic_QA':'pending'}
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('video');p.add_argument('fps',type=int);p.add_argument('output');a=p.parse_args()
 r=subprocess.run(['ffmpeg','-v','error','-i',a.video,'-vf','crop=720:150:0:390,scale=360:75:flags=area,format=gray','-f','rawvideo','-'],stdout=subprocess.PIPE,check=True).stdout
 if len(r)%N:raise ValueError('truncated ROI')
 q=roi(a.fps,[r[i:i+N] for i in range(0,len(r),N)]);Path(a.output).write_text(json.dumps(q,indent=2));raise SystemExit(0 if q['roi_motion_pass'] else 1)
