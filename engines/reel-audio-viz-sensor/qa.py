"""Strict technical QA for NEW equivalent native Audio Viz; silent data visualization."""
import hashlib,json,math,statistics,subprocess,sys,re
from pathlib import Path
from fractions import Fraction
from read_seek import read_seek
o=Path(sys.argv[1]);mp=o/'nz-audio-viz-sensor.mp4'
def req(q,msg):
 if not q:raise ValueError(msg)
def run(*args):return subprocess.check_output(args,text=True)
s=read_seek(o/'seek.json');a=json.loads((o/'analysis.json').read_text());r=json.loads((o/'prepare.json').read_text())
req(r["fixture"]=="new_equivalent_sensor_sweep_not_historical_exact" and r["pin"]=="abb8f8b0849714fe220bf7a8c49b4e00b6e96079","Native equivalent declared")
req(a["data_sha256"]==r["analysis_sha256"]=="ef2becf0e150303b63a7a81f4a19d2c5fb7cbab8ab8c9c5d0c7c584a4170c0f5" and a["unique_rows"]==a["unique_bands"]==360 and a["wave_samples_verified"]==23040 and a["stationary_dft_bin"]==96 and a["max_peak_rel_err"]<.12 and a["pcm_saved"] is False and a["soundtrack"] is False,"Actual native FFT analysis proof")
req(s["frames"]==360 and s["fps"]==60 and s["prewarm"]==16 and s["exact_rounds"]==2 and s["unique_seeks"]==8 and s["deterministic"] and s["source_unique"]==360 and s["band_rows_unique"]==360 and s["bar_geometry_checks"]==25920 and s["wave_point_checks"]==46080 and s["max_bar_geo_error"]<1e-9 and s["max_wave_geo_error"]<1e-9 and s["silent"],"Source exact native at 60fps")
p=json.loads(run('ffprobe','-v','error','-show_streams','-show_format','-show_frames','-of','json',str(mp)))
req(len(p['streams'])==1,'Silent video only');v=p['streams'][0]
req((v['width'],v['height'])==(720,1280) and v['codec_type']=='video' and Fraction(v['avg_frame_rate'])==60 and Fraction(v['r_frame_rate'])==60 and int(v['nb_frames'])==360,'Geometry/CFR60')
req(all(v.get(k)=='bt709' for k in ('color_space','color_transfer','color_primaries')),'BT709')
pts=[float(f['best_effort_timestamp_time']) for f in p['frames'] if f['media_type']=='video'];err=max(abs(t-i/60) for i,t in enumerate(pts))
dur=float(p['format']['duration']);req(len(pts)==360 and err<=1e-5 and abs(dur-360/60)<.002,'PTS/duration')
d=[x.split(',')[-1].strip() for x in run('ffmpeg','-v','error','-i',str(mp),'-map','0:v:0','-f','framemd5','-').splitlines() if x and not x.startswith('#')]
req(len(d)==360 and len(set(d))==360,'Decoded frame uniqueness')
m=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',str(mp),'-vf','blackdetect=d=0.15:pix_th=0.10,freezedetect=n=-50dB:d=0.5','-an','-f','null','-'],capture_output=True,text=True,check=True).stderr
(o/'motion.log').write_text(m);req('black_start:' not in m and 'freeze_start:' not in m,'Black/freeze')
native=re.search(r"360/360 frames\s+(\d+)s",(o/'render.log').read_text());req(native,'Renderer native capture count missing')
def raw(filt,w,h):
 b=subprocess.check_output(['ffmpeg','-v','error','-i',str(mp),'-vf',filt+',format=gray','-f','rawvideo','-']);n=w*h;req(len(b)==n*360,'Raw frame count');return b,n
def metric(b,n,step,start=0,end=360):
 vals=[sum(abs(x-y) for x,y in zip(b[(i-step)*n:(i-step+1)*n],b[i*n:(i+1)*n]))/n for i in range(start+step,end,step)]
 return {'pairs':len(vals),'median_luma_delta':statistics.median(vals),'near_fraction_lt_0_25':sum(x<.25 for x in vals)/len(vals)}
b,n=raw('scale=180:320:flags=area',180,320);adj=metric(b,n,1);matched=metric(b,n,2);req(matched['median_luma_delta']>=.25 and matched['near_fraction_lt_0_25']<=.7,'Global motion gate')
ring,nr=raw('crop=640:590:40:200,scale=160:148:flags=area',160,148)
wave,nw=raw('crop=640:150:40:825,scale=160:38:flags=area',160,38)
ring_m=metric(ring,nr,2);wave_m=metric(wave,nw,2);ring_tail=metric(ring,nr,2,300);wave_tail=metric(wave,nw,2,300)
for x in [ring_m,wave_m,ring_tail,wave_tail]:req(x['median_luma_delta']>=.25 and x['near_fraction_lt_0_25']<=.7,'Real per-data-ROI motion gate')
subprocess.run(['ffmpeg','-v','error','-i',str(mp),'-vf',"select='not(mod(n,30))',scale=180:320,tile=4x3",'-frames:v','1','-y',str(o/'sheet.jpg')],check=True)
receipt={**r,"qa_tecnico":"PASS","qa_artistico":"PENDENTE","publicacao":False,"frames":360,"fps":60,"duration":dur,"native_frames":360,"decoded_unique":360,"source_unique":360,"source_bands_unique":360,"size":[720,1280],"color":"BT.709","audio_tracks":0,"render_seconds":int(native.group(1)),"max_pts_error":err,"black_or_freeze":False,"analysis":a,"source_seek":s,"motion_adjacent_60":adj,"motion_matched_30":matched,"ring_roi":ring_m,"wave_roi":wave_m,"ring_tail_roi":ring_tail,"wave_tail_roi":wave_tail,"render_sha256":hashlib.sha256(mp.read_bytes()).hexdigest()}
(o/'receipt.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n');print(json.dumps(receipt))
