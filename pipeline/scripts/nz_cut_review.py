#!/usr/bin/env python3
"""NZ: local evidence for the human cut/continuity review; never authorizes publication."""
import argparse
import hashlib
import json
import math
import re
import subprocess
from fractions import Fraction
from pathlib import Path

TILE_W, TILE_H = 216, 384
MAX_FRAMES = 36000

def build_cut_samples(plan, radius=3):
    if not isinstance(plan,dict) or not isinstance(plan.get('planos'),list) or not 2<=len(plan['planos'])<=100:
        raise ValueError('plan must contain 2–100 declared shots')
    if type(radius) is not int or not 1<=radius<=12:raise ValueError('radius must be an integer in 1–12')
    shots=[];seen=set();total=0
    for s in plan['planos']:
        if not isinstance(s,dict):raise ValueError('invalid shot')
        n=s.get('frames'); name=s.get('id')
        if type(n) is not int or not 1<=n<=MAX_FRAMES or not isinstance(name,str) or not re.fullmatch(r'[A-Za-z0-9_-]{1,64}',name) or name in seen:
            raise ValueError('invalid/repeated shot ID or frame count')
        seen.add(name); shots.append((name,total,total+n)); total+=n
        if total>MAX_FRAMES:raise ValueError('plan exceeds frame budget')
    cuts=[]
    for (prev,a,b),(nxt,c,d) in zip(shots,shots[1:]):
        cuts.append({'from':prev,'to':nxt,'boundary':b,'frames':[max(a,b-radius),b-1,c,min(d-1,c+radius-1)]})
    return total,cuts

def validate_timestamps(timestamps,expected,fps):
    if len(timestamps)!=expected:raise ValueError(f'frame count mismatch: declared {expected}, actual {len(timestamps)}')
    try: pts=[float(x) for x in timestamps]
    except (TypeError,ValueError) as error:raise ValueError('missing frame timestamp') from error
    if not pts or not all(math.isfinite(x) for x in pts):raise ValueError('invalid timestamps')
    for i,t in enumerate(pts):
        # 1ms tolerance accounts for integer container time bases and ffprobe rounding.
        if i and (t<=pts[i-1] or abs(t-pts[0]-i/float(fps))>.0011):raise ValueError(f'non-CFR or wrong fps at decoded frame {i}')
    return pts

def local_file(s):
    p=Path(s).expanduser()
    if p.is_symlink() or not p.is_file():raise ValueError('expected existing regular local file, no symlink')
    return p.resolve()

def digest(path):
    h=hashlib.sha256()
    with path.open('rb') as f:
        for chunk in iter(lambda:f.read(1024*1024),b''):h.update(chunk)
    return h.hexdigest()

def checked(args,timeout=180):
    p=subprocess.run(args,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=timeout,check=False)
    if p.returncode:raise ValueError(f'{args[0]} failed, exit {p.returncode}: {p.stderr.decode(errors="replace")[-500:]}')
    return p.stdout

def make_review(video,plan_file,out,fps,radius=3):
    from PIL import Image,ImageDraw
    video,plan_file=local_file(video),local_file(plan_file)
    if type(fps) is not int or not 1<=fps<=60:raise ValueError('declared integer fps must be 1–60')
    if plan_file.stat().st_size>2*1024*1024:raise ValueError('plan too large')
    total,cuts=build_cut_samples(json.loads(plan_file.read_text(encoding='utf-8')),radius)
    out=Path(out).expanduser();out.mkdir(parents=True,exist_ok=False)
    report={'schema':1,'status':'failed','publication':False,'artistic_qa':'pending','video_sha256':digest(video),'plan_sha256':digest(plan_file),'expected_frames':total,'declared_fps':fps,'cuts':cuts,'warnings':[],'sheets':[]}
    try:
        info=json.loads(checked(['ffprobe','-v','error','-protocol_whitelist','file,pipe','-select_streams','v:0','-show_frames','-show_streams','-show_entries','frame=best_effort_timestamp_time:stream=width,height,r_frame_rate,avg_frame_rate,color_range,color_space,color_transfer,color_primaries','-of','json',str(video)]))
        streams=info.get('streams',[])
        if len(streams)!=1:raise ValueError('no unique primary video stream')
        stream=streams[0];pts=validate_timestamps([x.get('best_effort_timestamp_time') for x in info.get('frames',[])],total,Fraction(fps))
        report.update({'actual_frames':len(pts),'width':stream.get('width'),'height':stream.get('height'),'color':{k:stream.get(k) for k in ['color_range','color_space','color_transfer','color_primaries']}})
        indices=sorted({f for c in cuts for f in c['frames']})
        exp='+'.join(f'eq(n,{f})' for f in indices)
        raw=checked(['ffmpeg','-v','error','-protocol_whitelist','file,pipe','-i',str(video),'-map','0:v:0','-an','-sn','-dn','-vf',f"select='{exp}',scale={TILE_W}:{TILE_H}:force_original_aspect_ratio=decrease,pad={TILE_W}:{TILE_H}:(ow-iw)/2:(oh-ih)/2:color=black",'-fps_mode','passthrough','-pix_fmt','rgb24','-f','rawvideo','pipe:1'])
        framebytes=TILE_W*TILE_H*3
        if len(raw)!=framebytes*len(indices):raise ValueError('extracted image count mismatch')
        frames={n:Image.frombytes('RGB',(TILE_W,TILE_H),raw[i*framebytes:(i+1)*framebytes]) for i,n in enumerate(indices)}
        for cut in cuts:
            cut['seconds']=[round(pts[n]-pts[0],6) for n in cut['frames']]
            if frames[cut['boundary']-1].tobytes()==frames[cut['boundary']].tobytes():report['warnings'].append(f"identical review thumbnails at {cut['from']} -> {cut['to']}; inspect continuity")
        for page in range(0,len(cuts),4):
            rows=cuts[page:page+4];row_h=TILE_H+50
            sheet=Image.new('RGB',(4*TILE_W,len(rows)*row_h),(24,31,39));draw=ImageDraw.Draw(sheet)
            for y,cut in enumerate(rows):
                yy=y*row_h;draw.text((7,yy+5),f"CUT {page+y+1} | {cut['from']} -> {cut['to']} | frame {cut['boundary']}",fill='white')
                for x,(n,s) in enumerate(zip(cut['frames'],cut['seconds'])):
                    xx=x*TILE_W;label=['ANTES','ULTIMO ANTES','PRIMEIRO DEPOIS','DEPOIS'][x]
                    draw.text((xx+7,yy+25),f'{label}: {n} / {s:.3f}s',fill='#ffd642');sheet.paste(frames[n],(xx,yy+45))
            name=f'cuts-{page//4+1:02d}.jpg';sheet.save(out/name,quality=90,subsampling=0);report['sheets'].append(name)
        report['status']='evidence_ready';report['sampled_frames']=len(indices)
    except Exception as error:
        report['error']=str(error);raise
    finally:
        (out/'cut-review.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    return report

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--video',required=True);p.add_argument('--plan',required=True);p.add_argument('--out',required=True);p.add_argument('--fps',required=True,type=int);p.add_argument('--radius',default=3,type=int);args=p.parse_args()
    try:
        q=make_review(args.video,args.plan,args.out,args.fps,args.radius)
        print(json.dumps({k:q[k] for k in ('status','actual_frames','sampled_frames','sheets','warnings','artistic_qa','publication')},ensure_ascii=False));return 0
    except Exception as error:
        print(f'QA evidence blocked: {error}');return 1

if __name__=='__main__':raise SystemExit(main())
