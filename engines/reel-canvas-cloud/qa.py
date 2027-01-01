"""Generic candidate QA. No external dependencies; read FFmpeg/FFprobe outputs from the disposable workspace."""
import hashlib,json,pathlib,statistics,subprocess,sys
d=pathlib.Path(sys.argv[1]);spec=json.loads((d/'spec.json').read_text());out=d/'out';n=spec['frames'];fps=spec['fps']
native=json.loads((out/'frames.json').read_text());seek=json.loads((out/'qa.json').read_text())
assert native['style_id']==spec['id'] and native['source_blob']==spec['source_blob'] and native['mode']==spec['mode']
assert native['native']==native['unique']==n and native['adjacentDuplicates']==0
assert len(seek)==10 and all(x['same'] and x['stateEqual'] for x in seek)
if 'seek_frames' in spec['qa']:assert [x['f'] for x in seek]==spec['qa']['seek_frames']
rep={'style_id':spec['id'],'source_blob':spec['source_blob'],'source_sha256':spec['source_sha256'],'source_hashes':spec['hashes'],'native':n,'unique_native':native['unique'],'seconds':native['seconds'],'frames':n,'fps':fps,'duration':n/fps,'mode':spec['mode'],'manual_t_to_k':spec['mode']=='rs-manual-direct-caption','direct_RS_renderAt':spec['mode']=='rs-native','proof_only':True,'gateway_ready':False,'publication':False}
for name in ['master','review']:
 p=out/f'{name}.mp4'
 j=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(p)]))
 assert len(j['streams'])==1
 v=j['streams'][0]
 assert (v['codec_type'],v['width'],v['height'],v['r_frame_rate'],v['avg_frame_rate'],int(v['nb_frames']))==('video',720,1280,f'{fps}/1',f'{fps}/1',n)
 assert abs(float(j['format']['duration'])-n/fps)<.002 and v['color_space']==v['color_transfer']==v['color_primaries']=='bt709'
 pts=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_frames','-show_entries','frame=best_effort_timestamp_time','-of','json',str(p)]))
 assert len(pts['frames'])==n and all(abs(float(x['best_effort_timestamp_time'])-i/fps)<.000002 for i,x in enumerate(pts['frames']))
 hashes=[l.split(',')[-1].strip() for l in subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-map','0:v','-an','-f','framemd5','-']).decode().splitlines() if not l.startswith('#')]
 assert len(hashes)==len(set(hashes))==n
 rep[name]={'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'bytes':p.stat().st_size,'unique_decoded':n,'pts_valid':True}
for name in ['source','master','review']:
 log=(out/f'{name}-quality.log').read_text()
 assert not any(x in log for x in ['freeze_start','black_start']),name
# Actual decoded movement, no camera in this fixture. Crop excludes text/labels.
raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(out/'review.mp4'),'-vf','scale=180:320:flags=area,format=gray','-f','rawvideo','-'])
assert len(raw)==n*180*320
x0,y0,x1,y1=spec['qa']['roi180'];lag=spec['qa']['lag_frames'];assert 0<=x0<x1<=180 and 0<=y0<y1<=320 and 1<=lag<n
frame=180*320
def mad(a,b):return sum(abs(i-j) for i,j in zip(a,b))/len(a)
def crop(i):return b''.join(raw[i*frame+y*180+x0:i*frame+y*180+x1] for y in range(y0,y1))
r=[crop(i) for i in range(n)];v=[mad(r[i],r[i-lag]) for i in range(lag,n)]
full=[mad(raw[i*frame:(i+1)*frame],raw[(i-lag)*frame:(i-lag+1)*frame]) for i in range(lag,n)]
adj=[mad(raw[i*frame:(i+1)*frame],raw[(i-1)*frame:i*frame]) for i in range(1,n)]
rep['motion']={'roi_lag_min':min(v),'roi_lag_median':statistics.median(v),'whole_lag_min':min(full),'whole_lag_median':statistics.median(full),'adjacent_mad_median':statistics.median(adj),'adjacent_below_0.35':sum(x<.35 for x in adj)}
assert min(v)>=spec['qa']['min_roi_mad']
if spec['qa'].get('luma_profile')=='black-typography':
 assert spec['id']=='reel-skills-kinetic-black' and spec['qa']['path_motion']=={'roi180':[0,62,180,225],'min_mad':8}
 # True pendulum-only ROI excludes title, direction meter, phase text; a .5s return
 # can share an endpoint, so integrate actual consecutive luma displacement.
 px0,py0,px1,py1=spec['qa']['path_motion']['roi180']
 def pcrop(i):return b''.join(raw[i*frame+y*180+px0:i*frame+y*180+px1] for y in range(py0,py1))
 pframes=[pcrop(i) for i in range(n)]
 padj=[mad(pframes[i],pframes[i-1]) for i in range(1,n)]
 pathmad=[sum(padj[i:i+lag]) for i in range(n-lag)]
 endpoints=[mad(pframes[i],pframes[i-lag]) for i in range(lag,n)]
 rep['motion']['pendulum_path_lag_min']=min(pathmad);rep['motion']['pendulum_path_lag_median']=statistics.median(pathmad)
 rep['motion']['pendulum_endpoint_lag_min']=min(endpoints)
 assert min(pathmad)>=spec['qa']['path_motion']['min_mad']
if 'glitch_luma' in spec['qa']:
 effect=spec['qa']['glitch_luma'];assert spec['id']=='reel-skills-glitch-cut' and effect=={'pixel_delta':50,'max_fraction':.08,'max_mean':10}
 max_fraction=0.0;max_mean=0.0
 for i in range(1,n):
  delta=[abs(a-b) for a,b in zip(raw[i*frame:(i+1)*frame],raw[(i-1)*frame:i*frame])]
  max_fraction=max(max_fraction,sum(v>=effect['pixel_delta'] for v in delta)/frame)
  max_mean=max(max_mean,sum(delta)/frame)
 rep['motion']['glitch_max_broad_luma_fraction_ge50']=max_fraction;rep['motion']['glitch_max_average_luma_delta']=max_mean
 assert max_fraction<=effect['max_fraction'] and max_mean<=effect['max_mean']
(out/'receipt.json').write_text(json.dumps(rep,indent=2,sort_keys=True));print(json.dumps(rep,sort_keys=True))
