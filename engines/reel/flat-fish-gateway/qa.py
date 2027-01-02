import json,subprocess,hashlib
from pathlib import Path
out=Path('gateway-out');p=out/'fish.mp4';r=json.loads((out/'receipt.json').read_text());assert r['estado']=='native_rendered'
info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_frames','-show_streams','-show_format','-of','json',str(p)],text=True))
assert len(info['streams'])==1
s=info['streams'][0]
assert (s['codec_type'],s['width'],s['height'],s['r_frame_rate'],s['avg_frame_rate'],int(s['nb_frames']))==('video',720,1280,'60/1','60/1',576)
assert all(s.get(k)=='bt709' for k in ('color_primaries','color_transfer','color_space')) and s.get('color_range')=='tv'
pts=[float(x['best_effort_timestamp_time']) for x in info['frames'] if x['media_type']=='video'];assert len(pts)==576
err=max(abs(t-i/60) for i,t in enumerate(pts));assert err<1e-5
assert abs(float(info['format']['duration'])-9.6)<.002
md5=[x.split(',')[-1].strip() for x in subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-f','framemd5','-'],text=True).splitlines() if not x.startswith('#')]
assert len(md5)==len(set(md5))==576
for name,vf in [('full','blackdetect=d=0.15:pix_th=0.10,freezedetect=n=-50dB:d=0.5'),('scaled','scale=180:320,blackdetect=d=0.15:pix_th=0.10,freezedetect=n=-50dB:d=0.5')]:
 log=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',str(p),'-vf',vf,'-an','-f','null','-'],capture_output=True,text=True,check=True).stderr
 (out/(name+'-quality.log')).write_text(log)
 assert 'freeze_start:' not in log and 'black_start:' not in log,name
raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-vf','scale=180:320,crop=170:80:5:170,format=gray','-f','rawvideo','-'])
n=170*80;assert len(raw)==576*n
hashes=[hashlib.sha256(raw[i:i+n]).hexdigest() for i in range(0,len(raw),n)]
moving=sum(a!=b for a,b in zip(hashes,hashes[1:]));assert moving>=550
r.update(estado='rendered',render_executado=True,qa_tecnico='PASS',qa_artistico='PENDENTE',publicacao=False,qa_export={'frames':576,'unique_decoded':576,'fps':60,'bt709':'tv','max_pts_error':err,'decoded_roi_pairs_moving':moving,'sha256_mp4':hashlib.sha256(p.read_bytes()).hexdigest(),'bytes':p.stat().st_size})
(out/'receipt.json').write_text(json.dumps(r,sort_keys=True,ensure_ascii=False,indent=2)+'\n')
print('Flat fish native proof: technical export PASS, artistic PENDING')
