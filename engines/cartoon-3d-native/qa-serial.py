import hashlib,json,math,statistics,subprocess,sys,re
from pathlib import Path
from fractions import Fraction
o=Path(sys.argv[1]);mp=o/'nz-cartoon-native.mp4'
def req(q,msg):
 if not q:raise ValueError(msg)
def run(*a):return subprocess.check_output(a,text=True)
s=json.loads((o/'serial-seek.json').read_text());a=json.loads((o/'physical.json').read_text());pr=json.loads((o/'projection.json').read_text())
req(a['frames']==540 and a['fps']==60 and a['grip']==343 and a['maxGap']<=1e-9 and a['minAngle']>=30 and a['tail']>20,'physical analytic gate');req(all(0<x<lim for x,lim in zip(pr['bounds'],[720,1280,720,1280])),'projected bounds')
req(s['contract']=='single_persistent_context_only' and s['historical_cross_context_exact'] is False and s['historical_cross_context_run']==53095623095,'Explicit historical cross-context failure required')
req(s['ctx_count']==1 and s['native_trace_count']==594 and s['captures']==594,'One complete persistent context')
req(s['preflight_exact_pairs']==8 and s['postflight_exact_pairs']==8 and s['pre_post_exact_pairs']==8 and s['source_anchor_exact_pairs']==16 and s['all_same_context_exact'] and len(s['checks'])==40 and all(c['exact'] for c in s['checks']),'Strict exact same-context seek/source contract')
req(s['frames']==540 and s['fps']==60 and s['source_png_unique']==540 and s['source_rgba_unique']==540 and s['max_contact_white_fraction']<=.01,'Source frame and contact white gate')
def md5(out):return [x.split(',')[-1].strip() for x in out.splitlines() if x and not x.startswith('#')]
src=md5(run('ffmpeg','-v','error','-framerate','60','-i',str(o/'frames/frame-%04d.png'),'-map','0:v:0','-f','framemd5','-'))
req(len(src)==540 and len(set(src))==540,'Source decoded pixel uniqueness')
p=json.loads(run('ffprobe','-v','error','-show_streams','-show_format','-show_frames','-of','json',str(mp)))
req(len(p['streams'])==1,'silent video only');v=p['streams'][0]
req((v['width'],v['height'])==(720,1280) and v['codec_type']=='video' and Fraction(v['avg_frame_rate'])==60 and Fraction(v['r_frame_rate'])==60 and int(v['nb_frames'])==540,'Geometry/CFR60')
req(all(v.get(k)=='bt709' for k in ('color_space','color_transfer','color_primaries')),'BT709')
pts=[float(f['best_effort_timestamp_time']) for f in p['frames'] if f['media_type']=='video'];err=max(abs(t-i/60) for i,t in enumerate(pts))
dur=float(p['format']['duration']);req(len(pts)==540 and err<=1e-5 and abs(dur-540/60)<.002,'PTS/duration')
d=md5(run('ffmpeg','-v','error','-i',str(mp),'-map','0:v:0','-f','framemd5','-'));req(len(d)==540 and len(set(d))==540,'Decoded frame uniqueness')
m=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',str(mp),'-vf','blackdetect=d=0.15:pix_th=0.10,freezedetect=n=-50dB:d=0.5','-an','-f','null','-'],capture_output=True,text=True,check=True).stderr
(o/'motion.log').write_text(m);req('black_start:' not in m and 'freeze_start:' not in m,'Black/freeze')
def raw(filt,w,h):
 b=subprocess.check_output(['ffmpeg','-v','error','-i',str(mp),'-vf',filt+',format=gray','-f','rawvideo','-']);n=w*h;req(len(b)==n*540,'raw frame count');return b,n
def metric(b,n,step,start=0,end=540):
 vals=[sum(abs(x-y) for x,y in zip(b[(i-step)*n:(i-step+1)*n],b[i*n:(i+1)*n]))/n for i in range(start+step,end,step)]
 return {'pairs':len(vals),'median_luma_delta':statistics.median(vals),'near_fraction_lt_0_25':sum(x<.25 for x in vals)/len(vals)}
b,n=raw('scale=180:320:flags=area',180,320)
adj=metric(b,n,1);matched=metric(b,n,2);req(matched['median_luma_delta']>=.25 and matched['near_fraction_lt_0_25']<=.70,'Global matched motion gate')
r,rn=raw('crop=520:780:110:325,scale=130:195:flags=area',130,195)
roi=metric(r,rn,2,450,540);req(roi['median_luma_delta']>=.25 and roi['near_fraction_lt_0_25']<=.70,'Final fixed camera actor ROI gate')
# actual source contact sheet, no story/reference material
subprocess.run(['ffmpeg','-v','error','-i',str(mp),'-vf',"select='not(mod(n,30))',scale=180:320,tile=6x3",'-frames:v','1','-y',str(o/'sheet.jpg')],check=True)
receipt={'style':'cartoon-3d-short','native_renderer':'Three.js + Remotion ThreeCanvas + upstream InkPass/LensBlur/Pen/Pool/Actor','origin_pin':'e3b817b6afc6cd413466d43f11ba31209e034bbf','contract':'single_persistent_context_only','context_count':1,'settled_source_frames':540,'white_contact_gate':True,'max_contact_white_fraction':s['max_contact_white_fraction'],'qa_tecnico':'PASS_SINGLE_CONTEXT_ONLY','qa_cross_context':'FAIL_HISTORICAL','cross_context_run':53095623095,'qa_artistico':'PENDENTE','publicacao':False,'frames':540,'fps':60,'duration':dur,'source_png_unique':540,'source_decoded_unique':len(set(src)),'decoded_unique':len(set(d)),'size':[720,1280],'color':'BT.709','max_pts_error':err,'black_or_freeze':False,'motion_adjacent_60':adj,'motion_matched_30':matched,'tail_fixed_camera_roi':roi,'physical':a,'projection_bounds':pr,'exact_preflight_pairs':8,'exact_postflight_pairs':8,'pre_post_pairs':8,'source_anchor_pairs':16,'warmup_frames':16,'total_native_captures':594,'render_seconds':s['render_seconds'],'render_sha256':hashlib.sha256(mp.read_bytes()).hexdigest()}
(o/'receipt.json').write_text(json.dumps(receipt,indent=2)+'\n');print(json.dumps(receipt))
