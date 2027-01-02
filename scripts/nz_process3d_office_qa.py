"""Dedicated strict actual encoded Process3D gate; no shared QA changes."""
import hashlib,json,re,statistics,subprocess
from pathlib import Path
from nz_process3d_fixture import ROOT,require_render,require,canonical
def run(*a):return subprocess.check_output(a)
def motion_metrics(raw):
 n=180*320;require(len(raw)==n*540,'decoded_size')
 def mad(a,b):return sum(abs(x-y) for x,y in zip(a,b))/len(a)
 def metric(step):
  d=[mad(raw[(i-step)*n:(i-step+1)*n],raw[i*n:(i+1)*n]) for i in range(step,540,step)]
  return {'pairs':len(d),'median_luma_delta':statistics.median(d),'near_fraction_lt_0_25':sum(x<.25 for x in d)/len(d)}
 adjacent,matched=metric(1),metric(2)
 # Original historical perceptual thresholds retain exact values.
 require(matched['median_luma_delta']>=.22 and matched['near_fraction_lt_0_25']<=.75,'historical_motion')
 roi=[b''.join(raw[i*n+y*180+10:i*n+y*180+170] for y in range(65,260)) for i in range(540)]
 changed=sum(x!=y for x,y in zip(roi,roi[1:]));lag=[mad(x,y) for x,y in zip(roi,roi[30:])]
 require(changed>=450 and len(lag)==510 and min(lag)>.05,'decoded_roi')
 return adjacent,matched,{'moving_pairs':changed,'pairs':539,'lag_samples':510,'lag_min':min(lag)}
def main():
 r=require_render();o=ROOT/'gateway-out';v=ROOT/'unified-work/candidate.mp4'
 require(v.is_file() and not v.is_symlink() and 0<v.stat().st_size<=5000000,'candidate_file')
 p=json.loads(run('ffprobe','-v','error','-show_streams','-show_format','-show_frames','-of','json',str(v)));require(len(p['streams'])==1,'video_only');s=p['streams'][0]
 require(s['codec_type']=='video' and (s['width'],s['height'])==(720,1280) and s['avg_frame_rate']==s['r_frame_rate']=='60/1' and int(s['nb_frames'])==540,'cfr')
 require(s['color_range']=='tv' and all(s.get(k)=='bt709' for k in ('color_space','color_transfer','color_primaries')),'bt709')
 pts=[float(f['best_effort_timestamp_time']) for f in p['frames'] if f['media_type']=='video'];require(len(pts)==540,'pts_count')
 e=max(abs(t-i/60) for i,t in enumerate(pts));require(e<=1e-6 and abs(float(p['format']['duration'])-9)<.002,'pts')
 hh=[l.rsplit(',',1)[-1].strip() for l in run('ffmpeg','-v','error','-i',str(v),'-map','0:v:0','-f','framemd5','-').decode().splitlines() if l and not l.startswith('#')];require(len(hh)==len(set(hh))==540,'decoded_unique')
 sh=[l.rsplit(',',1)[-1].strip() for l in (o/'process3d-source-decoded.md5').read_text().splitlines() if l and not l.startswith('#')];require(len(sh)==len(set(sh))==540,'source_decoded_unique')
 for name,vf in [('historical','blackdetect=d=0.15:pix_th=0.1,freezedetect=n=-60dB:d=0.65'),('strict-full','blackdetect=d=0.15:pix_th=0.10:pic_th=0.98,freezedetect=n=-50dB:d=0.5'),('strict-scaled','scale=180:320,blackdetect=d=0.15:pix_th=0.10:pic_th=0.98,freezedetect=n=-50dB:d=0.5')]:
  g=subprocess.run(['ffmpeg','-hide_banner','-nostdin','-xerror','-i',str(v),'-vf',vf,'-an','-f','null','-'],capture_output=True,text=True);(o/('process3d-'+name+'.log')).write_text(g.stderr);require(g.returncode==0 and not re.search(r'freeze_start|black_start',g.stderr),'freeze_black')
 raw=run('ffmpeg','-v','error','-i',str(v),'-vf','scale=180:320:flags=area,format=gray','-f','rawvideo','-');a,m,roi=motion_metrics(raw)
 qa={'width':720,'height':1280,'frames':540,'unique':540,'source_decoded_unique':540,'fps':60,'duration':9,'pts_maxerror':e,'color':'BT709 TV','alerts':[],'audio':'mudo','bytes':v.stat().st_size,'sha256':hashlib.sha256(v.read_bytes()).hexdigest(),'motion_adjacent_60':a,'motion_matched_30':m,'process3d_roi':roi,'native_source_frame_list_sha256':r['check_nativo_browser']['source_frame_list_sha256'],'config_sha256':r['config_sha256'],'origin_sha256':r['origem_sha256_declarado'],'derived_scene_sha256':r['sha256_fonte_adaptada']}
 subprocess.run(['ffmpeg','-v','error','-i',str(v),'-vf','fps=2,scale=180:320,tile=6x3','-frames:v','1',str(o/'folha.jpg')],check=True)
 (o/'qa.json').write_bytes(canonical(qa));v.rename(o/'review.mp4');r.update(estado='rendered',qa_tecnico='PASS',qa_artistico='PENDENTE',publicacao=False,render_executado=True,review_mp4_sha256=qa['sha256'],master=False);(o/'receipt.json').write_bytes(canonical(r))
if __name__=='__main__':main()
