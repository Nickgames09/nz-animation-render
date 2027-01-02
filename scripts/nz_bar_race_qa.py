"""Validate fully decoded candidate; move into public review artifact only on PASS."""
import argparse,json,hashlib,re,subprocess,math,statistics
from pathlib import Path
def run(args):return subprocess.check_output(args)
def require(ok):
 if not ok:raise ValueError('QA técnico bloqueado')
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--candidate',required=True,type=Path);ap.add_argument('--out',required=True,type=Path);ap.add_argument('--motor',choices=['reel-skills-bar-race','reel-skills-line-graph','reel-skills-timeline-rail','reel-skills-versus','reel-skills-code-live-split','reel-skills-kinetic-black','reel-skills-map-route','reel-skills-math-manim','reel-skills-shape-morph','reel-skills-flat-vector','reel-skills-probability-physics','reel-skills-sticker-explainer','reel-skills-pixel-16bit','reel-skills-single-line-art','reel-skills-blueprint','reel-skills-variety-captions','reel-skills-collage-annotated','reel-skills-chalkboard','reel-skills-boil-line','reel-skills-audio-viz','reel-skills-lego-brick','reel-skills-billboard-2-5d'],default='reel-skills-bar-race');a=ap.parse_args()
 if a.motor=='reel-skills-variety-captions':
  from nz_variety_captions_office_qa import main as variety_qa
  return variety_qa(a.candidate,a.out)
 if a.motor=='reel-skills-audio-viz':
  from nz_audio_viz_office_qa import main as audio_viz_qa
  return audio_viz_qa(a.candidate,a.out)
 v=a.candidate;o=a.out;receipt=o/'receipt.json';r=json.loads(receipt.read_bytes())
 frames=660 if a.motor=='reel-skills-pixel-16bit' else 570 if a.motor=='reel-skills-probability-physics' else 540 if a.motor in ('reel-skills-kinetic-black','reel-skills-chalkboard','reel-skills-lego-brick','reel-skills-billboard-2-5d') else 576
 require(r['motor']==a.motor and r['estado']=='checked' and r['operacao']=='render' and r['frames']==frames)
 require(v.is_file() and not v.is_symlink() and v.stat().st_size<=5000000)
 ss=json.loads(run(['ffprobe','-v','error','-show_streams','-of','json',str(v)]))['streams']
 require(len(ss)==1);s=ss[0]
 require(s['codec_type']=='video' and (s['width'],s['height'])==(720,1280) and s['r_frame_rate']==s['avg_frame_rate']=='60/1' and int(s['nb_frames'])==frames)
 require(s['color_range']=='tv' and all(s.get(k)=='bt709' for k in ('color_space','color_primaries','color_transfer')))
 pts=json.loads(run(['ffprobe','-v','error','-select_streams','v','-show_frames','-show_entries','frame=best_effort_timestamp_time','-of','json',str(v)]))['frames']
 require(len(pts)==frames)
 error=max(abs(float(f['best_effort_timestamp_time'])-i/60) for i,f in enumerate(pts));require(error<=1e-6)
 md5=run(['ffmpeg','-v','error','-i',str(v),'-map','0:v','-f','framemd5','-']).decode()
 hashes=[l.rsplit(',',1)[-1].strip() for l in md5.splitlines() if l and not l.startswith('#')]
 require(len(hashes)==len(set(hashes))==frames)
 gate=subprocess.run(['ffmpeg','-hide_banner','-i',str(v),'-vf','scale=180:320,freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10:pic_th=0.98','-f','null','-'],capture_output=True,text=True)
 (o/'gate.log').write_text(gate.stderr);require(gate.returncode==0 and not re.search(r'freeze_start|black_start',gate.stderr))
 raw=run(['ffmpeg','-v','error','-i',str(v),'-vf','scale=180:320,format=gray','-f','rawvideo','-']);n=180*320;require(len(raw)==frames*n)
 near=0
 for i in range(1,frames):
  d=[abs(x-y) for x,y in zip(raw[(i-1)*n:i*n],raw[i*n:(i+1)*n])]
  near+=sum(d)/n<=.2 and sum(x>5 for x in d)/n<=.005
 roi=None
 if a.motor=='reel-skills-versus':
  radii=r['check_nativo_estados']['radii'];require(len(radii)==2)
  roi=[]
  for cx,radius in zip((185,538),radii):
   # Inner 75% of each rotating disc, no belt/ground/camera pixels.
   cy=721-radius;ids=[y*180+x for y in range(320) for x in range(180) if ((4*x+2-cx)**2+(4*y+2-cy)**2)<=(.75*radius)**2]
   require(len(ids)>100)
   changed=near_roi=0
   for i in range(1,frames):
    a0=(i-1)*n;b0=i*n
    d=[abs(raw[a0+j]-raw[b0+j]) for j in ids]
    changed+=any(d);near_roi+=sum(d)/len(d)<=.2 and sum(z>5 for z in d)/len(d)<=.005
   require(changed==575)
   roi.append(dict(radius=radius,pixels=len(ids),changed=changed,near=near_roi,pairs=575))
 map_roi=None
 if a.motor=='reel-skills-map-route':
  from nz_geo_unified import require_render
  require_render(r)
  map_roi={}
  # Exact Map Route V3 historical decoded ROI gate: map changed every pair.
  for key,(x0,y0,x1,y1) in {'global':(0,0,180,320),'map':(18,70,162,206),'wheel':(18,220,70,275)}.items():
   ids=[y*180+x for y in range(y0,y1) for x in range(x0,x1)]
   changed=near_roi=0
   for i in range(1,frames):
    a0=(i-1)*n;b0=i*n
    d=[abs(raw[a0+j]-raw[b0+j]) for j in ids]
    changed+=any(d);near_roi+=sum(d)/len(d)<=.2 and sum(z>5 for z in d)/len(d)<=.005
   map_roi[key]={'changed':changed,'near':near_roi,'pairs':frames-1}
  require(map_roi['map']['changed']==575)
 pixel_roi=None
 if a.motor=='reel-skills-pixel-16bit':
  from nz_geo_unified import require_render
  require_render(r)
  statepath=o/'native-states.json';require(statepath.is_file() and not statepath.is_symlink())
  statebytes=statepath.read_bytes();require(hashlib.sha256(statebytes).hexdigest()==r['check_nativo_browser']['native_states_sha256'])
  states=json.loads(statebytes);require(type(states) is list and len(states)==660)
  fullgate=subprocess.run(['ffmpeg','-hide_banner','-i',str(v),'-vf','freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10','-f','null','-'],capture_output=True,text=True)
  (o/'pixel16-full-gate.log').write_text(fullgate.stderr);require(fullgate.returncode==0 and not re.search(r'freeze_start|black_start',fullgate.stderr))
  px=run(['ffmpeg','-v','error','-i',str(v),'-vf','scale=144:256:flags=neighbor,format=gray','-f','rawvideo','-']);require(len(px)==660*144*256)
  crops=[]
  for i,a0 in enumerate(states):
   h,c=a0['hero'],a0['camera'];x=max(0,min(94,math.floor(h['x']-c['x']+.5)-20));y=max(0,min(180,math.floor(h['baseY']+c['y']+.5)-68))
   start=i*144*256
   crops.append(b''.join(px[start+j*144+x:start+j*144+x+50] for j in range(y,y+76)))
  require(all(len(c)==3800 for c in crops));changed=st=mx=0
  for i in range(1,660):
   if crops[i]!=crops[i-1]:changed+=1;st=0
   else:st+=1;mx=max(mx,st)
  require(changed>=300 and mx<=30)
  pixel_roi={'moving_pairs':changed,'pairs':659,'max_static_frames':mx,'native_geometry_changed':r['check_nativo_browser']['geometry_changed']}
 brick_roi=None
 if a.motor=='reel-skills-lego-brick':
  from nz_geo_unified import require_render
  require_render(r)
  projection=o/'brick-native-projection.json';require(projection.is_file() and not projection.is_symlink() and hashlib.sha256(projection.read_bytes()).hexdigest()==r['check_nativo_browser']['projection_sha256'])
  fullgate=subprocess.run(['ffmpeg','-hide_banner','-i',str(v),'-vf','freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10','-f','null','-'],capture_output=True,text=True)
  (o/'brick-full-gate.log').write_text(fullgate.stderr);require(fullgate.returncode==0 and not re.search(r'freeze_start|black_start',fullgate.stderr))
  crops=[b''.join(raw[i*n+y*180+8:i*n+y*180+172] for y in range(36,294)) for i in range(frames)]
  changed=st=mx=0
  for i in range(1,frames):
   if crops[i]!=crops[i-1]:changed+=1;st=0
   else:st+=1;mx=max(mx,st)
  require(changed>=530 and mx<=12)
  endpoint=[sum(abs(a0-b0) for a0,b0 in zip(crops[i],crops[i-30]))/len(crops[i]) for i in range(30,frames)]
  require(min(endpoint)>.05 and statistics.median(endpoint)>.3)
  brick_roi={'moving_pairs':changed,'pairs':539,'max_static_frames':mx,'physical_endpoint_min':min(endpoint),'physical_endpoint_median':statistics.median(endpoint),'native_geometry_changed':r['check_nativo_browser']['geometry_changed']}
 billboard_roi=None
 if a.motor=='reel-skills-billboard-2-5d':
  from nz_geo_unified import require_render
  from nz_billboard_decoded_qa import verify_decoded_probes
  require_render(r)
  p=o/'billboard-probes.json';require(p.is_file() and not p.is_symlink());e=p.read_bytes();require(hashlib.sha256(e).hexdigest()==r['check_nativo_browser']['probe_sha256'])
  fullgate=subprocess.run(['ffmpeg','-hide_banner','-i',str(v),'-vf','freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10','-f','null','-'],capture_output=True,text=True)
  (o/'billboard-full-gate.log').write_text(fullgate.stderr);require(fullgate.returncode==0 and not re.search(r'freeze_start|black_start',fullgate.stderr))
  rgb=run(['ffmpeg','-v','error','-i',str(v),'-vf','scale=180:320:flags=neighbor,format=rgb24','-f','rawvideo','-'])
  decoded=verify_decoded_probes(rgb,json.loads(e),frames);del rgb
  crops=[b''.join(raw[i*n+y*180+8:i*n+y*180+172] for y in range(36,294)) for i in range(frames)]
  changed=st=mx=0
  for i in range(1,frames):
   if crops[i]!=crops[i-1]:changed+=1;st=0
   else:st+=1;mx=max(mx,st)
  require(changed>=530 and mx<=12)
  endpoint=[sum(abs(a0-b0) for a0,b0 in zip(crops[i],crops[i-30]))/len(crops[i]) for i in range(30,frames)]
  require(min(endpoint)>.05 and statistics.median(endpoint)>.3)
  billboard_roi={'moving_pairs':changed,'pairs':539,'max_static_frames':mx,'physical_endpoint_min':min(endpoint),'physical_endpoint_median':statistics.median(endpoint),'native_geometry_changed':r['check_nativo_browser']['geometry_changed'],**decoded}
 fish_roi=None
 if a.motor=='reel-skills-flat-vector':
  from nz_geo_unified import require_render
  require_render(r)
  fullgate=subprocess.run(['ffmpeg','-hide_banner','-i',str(v),'-vf','freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10','-f','null','-'],capture_output=True,text=True)
  (o/'flat-fish-full-gate.log').write_text(fullgate.stderr);require(fullgate.returncode==0 and not re.search(r'freeze_start|black_start',fullgate.stderr))
  ids=[y*180+x for y in range(170,250) for x in range(5,175)]
  changed=sum(any(raw[(i-1)*n+j]!=raw[i*n+j] for j in ids) for i in range(1,frames))
  require(changed>=550)
  fish_roi={'moving_pairs':changed,'pairs':575,'native_geometry_changed':r['check_nativo_browser']['geometry_changed']}
 sticker=None
 if a.motor=='reel-skills-sticker-explainer':
  from nz_geo_unified import require_render
  from nz_sticker_roi import sticker_roi
  require_render(r);sticker=sticker_roi(raw,frames)
  fullgate=subprocess.run(['ffmpeg','-hide_banner','-i',str(v),'-vf','freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10','-f','null','-'],capture_output=True,text=True)
  (o/'sticker-full-gate.log').write_text(fullgate.stderr);require(fullgate.returncode==0 and not re.search(r'freeze_start|black_start',fullgate.stderr))
 single_line_roi=None
 if a.motor=='reel-skills-single-line-art':
  from nz_geo_unified import require_render
  require_render(r)
  fullgate=subprocess.run(['ffmpeg','-hide_banner','-i',str(v),'-vf','freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10','-f','null','-'],capture_output=True,text=True)
  (o/'single-line-full-gate.log').write_text(fullgate.stderr);require(fullgate.returncode==0 and not re.search(r'freeze_start|black_start',fullgate.stderr))
  sh=[l.rsplit(',',1)[-1].strip() for l in (o/'single-line-source-decoded.md5').read_text().splitlines() if l and not l.startswith('#')]
  require(len(sh)==len(set(sh))==576)
  crop=lambda i:raw[i*n+45*180:i*n+225*180]
  z=[crop(i) for i in range(frames)]
  changed=sum(x!=y for x,y in zip(z,z[1:]));require(changed>=550)
  lag=[sum(abs(x-y) for x,y in zip(z[i-30],z[i]))/len(z[i]) for i in range(30,frames)]
  require(len(lag)==546 and min(lag)>.05)
  single_line_roi={'moving_pairs':changed,'pairs':575,'lag_samples':546,'lag_min':min(lag),'native_geometry_changed':r['check_nativo_browser']['geometry_changed'],'source_decoded_unique':576}
 boil_roi=None
 if a.motor=='reel-skills-boil-line':
  from nz_geo_unified import require_render
  require_render(r)
  fullgate=subprocess.run(['ffmpeg','-hide_banner','-nostdin','-xerror','-i',str(v),'-vf','freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10','-f','null','-'],capture_output=True,text=True)
  (o/'boil-line-full-gate.log').write_text(fullgate.stderr);require(fullgate.returncode==0 and not re.search(r'freeze_start|black_start',fullgate.stderr))
  for name in ('boil-line-source','boil-line-control'):
   md=o/(name+'-decoded.md5');g=o/(name+'-gate.log')
   require(md.is_file() and not md.is_symlink() and g.is_file() and not g.is_symlink())
   hs=[l.rsplit(',',1)[-1].strip() for l in md.read_text().splitlines() if l and not l.startswith('#')]
   require(len(hs)==len(set(hs))==576 and all(re.fullmatch(r'[0-9a-f]{32}',h) for h in hs))
   require(not re.search(r'freeze_start|black_start',g.read_text()))
  z=[raw[i*n+80*180:i*n+216*180] for i in range(frames)]
  lag=[sum(abs(x-y) for x,y in zip(z[i-30],z[i]))/len(z[i]) for i in range(30,frames)]
  require(len(lag)==546 and min(lag)>.05)
  b=r['check_nativo_browser']
  boil_roi={'moving_pairs':sum(x!=y for x,y in zip(z,z[1:])),'pairs':575,'lag_samples':546,'lag_min':min(lag),'native_geometry_changed':b['geometry_changed'],'control_geometry_changed':b['no_boil_geometry_changed'],'control_lag_min':b['no_boil_lag_min'],'source_decoded_unique':576,'control_decoded_unique':576}
 collage=None
 if a.motor=='reel-skills-collage-annotated':
  from nz_geo_unified import require_render
  from nz_collage_annotated_roi import collage_roi
  require_render(r);collage=collage_roi(raw,frames)
  fullgate=subprocess.run(['ffmpeg','-hide_banner','-nostdin','-xerror','-i',str(v),'-vf','freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10','-f','null','-'],capture_output=True,text=True)
  (o/'collage-annotated-full-gate.log').write_text(fullgate.stderr);require(fullgate.returncode==0 and not re.search(r'freeze_start|black_start',fullgate.stderr))
  sh=[l.rsplit(',',1)[-1].strip() for l in (o/'collage-annotated-source-decoded.md5').read_text().splitlines() if l and not l.startswith('#')]
  require(len(sh)==len(set(sh))==576);collage['source_decoded_unique']=576
 chalk_roi=None
 if a.motor=='reel-skills-chalkboard':
  from nz_geo_unified import require_render
  from nz_chalkboard_roi import chalkboard_roi
  require_render(r);chalk_roi=chalkboard_roi(raw,frames)
  fullgate=subprocess.run(['ffmpeg','-hide_banner','-nostdin','-xerror','-i',str(v),'-vf','freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10','-f','null','-'],capture_output=True,text=True)
  (o/'chalkboard-full-gate.log').write_text(fullgate.stderr);require(fullgate.returncode==0 and not re.search(r'freeze_start|black_start',fullgate.stderr))
  sh=[l.rsplit(',',1)[-1].strip() for l in (o/'chalkboard-source-decoded.md5').read_text().splitlines() if l and not l.startswith('#')]
  require(len(sh)==len(set(sh))==540);chalk_roi['source_decoded_unique']=540
 blueprint_roi=None
 if a.motor=='reel-skills-blueprint':
  from nz_geo_unified import require_render
  require_render(r)
  fullgate=subprocess.run(['ffmpeg','-hide_banner','-i',str(v),'-vf','freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10','-f','null','-'],capture_output=True,text=True)
  (o/'blueprint-full-gate.log').write_text(fullgate.stderr);require(fullgate.returncode==0 and not re.search(r'freeze_start|black_start',fullgate.stderr))
  sh=[l.rsplit(',',1)[-1].strip() for l in (o/'blueprint-source-decoded.md5').read_text().splitlines() if l and not l.startswith('#')]
  require(len(sh)==len(set(sh))==576)
  ids=[y*180+x for y in range(62,230) for x in range(8,172)]
  z=[bytes(raw[i*n+j] for j in ids) for i in range(frames)]
  lag=[sum(abs(x-y) for x,y in zip(z[i-30],z[i]))/len(z[i]) for i in range(30,frames)]
  require(len(lag)==546 and min(lag)>.05)
  blueprint_roi={'moving_pairs':sum(x!=y for x,y in zip(z,z[1:])),'pairs':575,'lag_samples':546,'lag_min':min(lag),'native_geometry_changed':r['check_nativo_browser']['geometry_changed'],'source_decoded_unique':576}
 probability_roi=None
 if a.motor=='reel-skills-probability-physics':
  from nz_geo_unified import require_render
  from nz_probability_roi import board_roi
  require_render(r);probability_roi=board_roi(raw,frames)
 shape_roi=None
 if a.motor=='reel-skills-shape-morph':
  from nz_geo_unified import require_render
  require_render(r)
  fullgate=subprocess.run(['ffmpeg','-hide_banner','-i',str(v),'-vf','freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10','-f','null','-'],capture_output=True,text=True)
  (o/'shape-morph-full-gate.log').write_text(fullgate.stderr);require(fullgate.returncode==0 and not re.search(r'freeze_start|black_start',fullgate.stderr))
  ids=[y*180+x for y in range(90,245) for x in range(20,170)]
  changed=0
  for i in range(1,frames):
   a0=(i-1)*n;b0=i*n
   changed+=any(raw[a0+j]!=raw[b0+j] for j in ids)
  require(changed>=550)
  shape_roi={'moving_pairs':changed,'pairs':575,'native_geometry_changed':r['check_nativo_browser']['geometry_changed']}
 math_roi=None
 if a.motor=='reel-skills-math-manim':
  from nz_geo_unified import require_render
  require_render(r)
  fullgate=subprocess.run(['ffmpeg','-hide_banner','-i',str(v),'-vf','freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10','-f','null','-'],capture_output=True,text=True)
  (o/'math-full-gate.log').write_text(fullgate.stderr);require(fullgate.returncode==0 and not re.search(r'freeze_start|black_start',fullgate.stderr))
  ids=[y*180+x for y in range(90,245) for x in range(20,170)]
  changed=0
  for i in range(166,466):
   a0=(i-1)*n;b0=i*n
   changed+=any(raw[a0+j]!=raw[b0+j] for j in ids)
  require(changed>=240)
  math_roi={'moving_pairs':changed,'pairs':300,'native_geometry_changed':r['check_nativo_browser']['geometry_changed']}
 output_roi=None
 if a.motor=='reel-skills-code-live-split':
  # Top drawing panel only: excludes editor, caption and application progress.
  ids=[y*180+x for y in range(35,165) for x in range(9,171)]
  output_roi=[]
  for j in range(6):
   changed=near_roi=0
   for i in range(j*96+1,(j+1)*96):
    a0=(i-1)*n;b0=i*n
    d=[abs(raw[a0+k]-raw[b0+k]) for k in ids]
    changed+=any(d);near_roi+=sum(d)/len(d)<=.2 and sum(z>5 for z in d)/len(d)<=.005
   require(changed>=15)
   output_roi.append(dict(stage=j,pixels=len(ids),changed=changed,near=near_roi,pairs=95))
 kinetic_roi=None
 if a.motor=='reel-skills-kinetic-black':
  # Retain historical full-resolution gate in addition to the common scaled gate.
  fullgate=subprocess.run(['ffmpeg','-hide_banner','-i',str(v),'-vf','freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10','-f','null','-'],capture_output=True,text=True)
  (o/'kinetic-full-gate.log').write_text(fullgate.stderr);require(fullgate.returncode==0 and not re.search(r'freeze_start|black_start',fullgate.stderr))
  # Exact historical pendulum path gate: excludes meter/title; actual decoded motion.
  c=r['check_nativo_browser'];require(c['samples']==c['unique']==540 and c['seek_pass']==10)
  for key,field in (('config_sha256','config_sha256'),('source_sha256','sha256_fonte_adaptada'),('origin_sha256','origem_sha256_declarado')):
   require(c[key]==r['check_nativo_estados'][key]==r[field])
  def crop(i,y0,y1):return raw[i*n+y0*180:i*n+y1*180]
  def mad(x,y):return sum(abs(a-b) for a,b in zip(x,y))/len(x)
  p=[crop(i,62,225) for i in range(frames)];f=[crop(i,62,274) for i in range(frames)]
  adj=[mad(p[i],p[i-1]) for i in range(1,frames)]
  path=[sum(adj[i:i+30]) for i in range(frames-30)]
  endpoint=[mad(f[i],f[i-30]) for i in range(30,frames)]
  require(min(path)>=8 and min(endpoint)>=1)
  kinetic_roi={'physical_path_min':min(path),'physical_path_median':statistics.median(path),'full_state_endpoint_min':min(endpoint),'full_state_endpoint_median':statistics.median(endpoint)}
 qa=dict(width=720,height=1280,frames=frames,unique=frames,fps=60,pts_maxerror=error,near=near,pairs=frames-1,color='BT709 TV',alerts=[],bytes=v.stat().st_size,sha256=hashlib.sha256(v.read_bytes()).hexdigest(),audio='mudo',wheel_roi=roi,code_output_roi=output_roi)
 if map_roi is not None:qa.update(map_roi=map_roi,config_sha256=r['config_sha256'],origin_sha256=r['origem_sha256_declarado'],derived_scene_sha256=r['sha256_fonte_adaptada'],native_source_frame_list_sha256=r['check_nativo_browser']['source_frame_list_sha256'])
 if pixel_roi is not None:qa.update(pixel_roi=pixel_roi,config_sha256=r['config_sha256'],origin_sha256=r['origem_sha256_declarado'],derived_scene_sha256=r['sha256_fonte_adaptada'],native_source_frame_list_sha256=r['check_nativo_browser']['source_frame_list_sha256'])
 if single_line_roi is not None:qa.update(single_line_roi=single_line_roi,config_sha256=r['config_sha256'],origin_sha256=r['origem_sha256_declarado'],derived_scene_sha256=r['sha256_fonte_adaptada'],native_source_frame_list_sha256=r['check_nativo_browser']['source_frame_list_sha256'])
 if brick_roi is not None:qa.update(brick_roi=brick_roi,config_sha256=r['config_sha256'],origin_sha256=r['origem_sha256_declarado'],derived_scene_sha256=r['sha256_fonte_adaptada'],native_source_frame_list_sha256=r['check_nativo_browser']['source_frame_list_sha256'])
 if billboard_roi is not None:qa.update(billboard_roi=billboard_roi,config_sha256=r['config_sha256'],origin_sha256=r['origem_sha256_declarado'],derived_scene_sha256=r['sha256_fonte_adaptada'],native_source_frame_list_sha256=r['check_nativo_browser']['source_frame_list_sha256'])
 if fish_roi is not None:qa.update(fish_roi=fish_roi,config_sha256=r['config_sha256'],origin_sha256=r['origem_sha256_declarado'],derived_scene_sha256=r['sha256_fonte_adaptada'],native_source_frame_list_sha256=r['check_nativo_browser']['source_frame_list_sha256'])
 if sticker is not None:qa.update(sticker_roi=sticker,native_source_frame_list_sha256=r['check_nativo_browser']['source_frame_list_sha256'])
 if boil_roi is not None:qa.update(boil_roi=boil_roi,config_sha256=r['config_sha256'],origin_sha256=r['origem_sha256_declarado'],derived_scene_sha256=r['sha256_fonte_adaptada'],native_source_frame_list_sha256=r['check_nativo_browser']['source_frame_list_sha256'],native_control_frame_list_sha256=r['check_nativo_browser']['no_boil_frame_list_sha256'])
 if collage is not None:qa.update(collage_roi=collage,config_sha256=r['config_sha256'],origin_sha256=r['origem_sha256_declarado'],derived_scene_sha256=r['sha256_fonte_adaptada'],native_source_frame_list_sha256=r['check_nativo_browser']['source_frame_list_sha256'])
 if chalk_roi is not None:qa.update(chalkboard_roi=chalk_roi,config_sha256=r['config_sha256'],origin_sha256=r['origem_sha256_declarado'],derived_scene_sha256=r['sha256_fonte_adaptada'],native_source_frame_list_sha256=r['check_nativo_browser']['source_frame_list_sha256'])
 if blueprint_roi is not None:qa.update(blueprint_roi=blueprint_roi,config_sha256=r['config_sha256'],origin_sha256=r['origem_sha256_declarado'],derived_scene_sha256=r['sha256_fonte_adaptada'],native_source_frame_list_sha256=r['check_nativo_browser']['source_frame_list_sha256'])
 if probability_roi is not None:qa.update(probability_roi=probability_roi,config_sha256=r['config_sha256'],origin_sha256=r['origem_sha256_declarado'],derived_scene_sha256=r['sha256_fonte_adaptada'],native_source_frame_list_sha256=r['check_nativo_browser']['source_frame_list_sha256'])
 if shape_roi is not None:qa.update(shape_roi=shape_roi,config_sha256=r['config_sha256'],origin_sha256=r['origem_sha256_declarado'],derived_scene_sha256=r['sha256_fonte_adaptada'],native_source_frame_list_sha256=r['check_nativo_browser']['source_frame_list_sha256'])
 if math_roi is not None:qa.update(math_roi=math_roi,config_sha256=r['config_sha256'],origin_sha256=r['origem_sha256_declarado'],derived_scene_sha256=r['sha256_fonte_adaptada'],native_source_frame_list_sha256=r['check_nativo_browser']['source_frame_list_sha256'])
 if kinetic_roi is not None:qa.update(kinetic_roi=kinetic_roi,config_sha256=r['config_sha256'],origin_sha256=r['origem_sha256_declarado'],derived_scene_sha256=r['sha256_fonte_adaptada'],native_source_frame_list_sha256=r['check_nativo_browser']['source_frame_list_sha256'])
 subprocess.run(['ffmpeg','-v','error','-i',str(v),'-vf','fps=2,scale=180:320,tile=6x4','-frames:v','1',str(o/'folha.jpg')],check=True)
 (o/'qa.json').write_text(json.dumps(qa,indent=2)+'\n')
 v.rename(o/'review.mp4')
 r.update(estado='rendered',qa_tecnico='PASS',qa_artistico='PENDENTE',publicacao=False,render_executado=True,review_mp4_sha256=qa['sha256'],audio='mudo',master=False)
 receipt.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__':main()
