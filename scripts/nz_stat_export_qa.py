#!/usr/bin/env python3
import json,pathlib,hashlib,subprocess,os
if not (os.getenv('GITHUB_ACTIONS')=='true' and os.getenv('RUNNER_ENVIRONMENT')=='github-hosted' and os.getenv('RUNNER_OS')=='Linux' and os.getenv('GITHUB_REPOSITORY')=='Nickgames09/nz-animation-render'):raise RuntimeError('Runner only')
p=pathlib.Path('out');v=p/'review.mp4'; import sys
if not __debug__:raise RuntimeError('Do not use python -O')
receipt=json.loads(pathlib.Path(sys.argv[1]).read_bytes())
for n,k in [('scene.js','sha256_fonte_adaptada'),('brief.json','sha256_brief_canonica'),('render.mjs','sha256_renderer_adaptado'),('assembled.js','sha256_scene_compilada'),('brief-input.json','origem_sha256_declarado')]:assert hashlib.sha256(pathlib.Path(n).read_bytes()).hexdigest()==receipt[k]
assert receipt['motor']=='reel-skills-stat-reveal' and receipt['publicacao'] is False and receipt['qa_artistico']=='PENDENTE' and receipt['operacao']=='render'
s=json.loads((p/'ffprobe.json').read_text())['streams'];assert len(s)==1 and s[0]['codec_type']=='video';s=s[0]
assert (s['width'],s['height'],s['r_frame_rate'],s['avg_frame_rate'],s['nb_frames'],s['color_space'],s['color_transfer'],s['color_primaries'],s['pix_fmt'])==(720,1280,'60/1','60/1','576','bt709','bt709','bt709','yuv420p')
pts=[float(x['best_effort_timestamp_time']) for x in json.loads((p/'pts.json').read_text())['frames']]
assert len(pts)==576 and all(abs(t-i/60)<.0001 for i,t in enumerate(pts))
md=[l.split(',')[-1].strip() for l in (p/'decoded.md5').read_text().splitlines() if l and not l.startswith('#')];assert len(md)==len(set(md))==576
f=json.loads((p/'frames.json').read_text());assert f['nativeUnique']==f['nativeFrames']==len(list((p/'frames').glob('f*.png')))==576
assert abs(float(s['duration'])-9.6)<.001 and v.stat().st_size<=int(4.5*1024*1024)
log=(p/'quality.log').read_text();assert 'freeze_start' not in log and 'black_start' not in log
# Fixed area of actual items/trays, no caption or counter masking movement.
required=sorted({f for a in range(0,575,24) for f in (a,min(a+30,575)) if min(a+30,575)-a>=24})
select='select='+'+'.join(f'eq(n\\,{f})' for f in required)+',scale=180:320,format=rgb24'
raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(v),'-an','-vf',select,'-fps_mode','passthrough','-f','rawvideo','-'])
stride=180*320*3;assert len(raw)==stride*len(required)
offsets={f:i*stride for i,f in enumerate(required)};x,y,w,h=12,117,156,161
indices=[3*(j*180+i) for j in range(y,y+h) for i in range(x,x+w)];windows=[]
for f0 in range(0,575,24):
 f1=min(f0+30,575)
 if f1-f0<24:break
 a,b=offsets[f0],offsets[f1]
 ds=[sum(abs(raw[a+k+c]-raw[b+k+c]) for c in range(3))/3 for k in indices]
 windows.append({'start':f0,'end':f1,'ratio':sum(d>12 for d in ds)/len(ds),'mae':sum(ds)/len(ds)})
assert len(windows)==23 and all(z['ratio']>.004 for z in windows)
(p/'roi.json').write_text(json.dumps({'roi':[x,y,w,h],'windows':windows,'minRatio':min(z['ratio'] for z in windows),'minMAE':min(z['mae'] for z in windows)},indent=2))
(p/'export-evidence.json').write_text(json.dumps({'schema':'nz-stat-reveal-cloud/1','source':'satyaxbt/reel-skills@abb8f8b0849714fe220bf7a8c49b4e00b6e96079','native_kit_blob':'46bb1c28b030a2e64519baba570974a88b7042e7','native_style_blob':'88659b3b751fd8e900ab2f64ebc2ff8122c531d3','manual_t_to_k':True,'direct_RS_renderAt':False,'historical_scene_sha256':'1d2cab9be846a5dd10e6ad387a53e08c4025212d138bc206528a190717e44220','source_sha256':receipt['sha256_fonte_adaptada'],'origin_sha256':receipt['origem_sha256_declarado'],'brief_sha256':receipt['sha256_brief_canonica'],'renderer_sha256':receipt['sha256_renderer_adaptado'],'native_frames':576,'decoded_unique':576,'encoded_fps':60,'duration':9.6,'bt709':True,'audio':False,'sha256':hashlib.sha256(v.read_bytes()).hexdigest(),'art_approved':False,'publication':False},indent=2))
