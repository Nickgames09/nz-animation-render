"""Dedicated Glossy-only decoded QA; exact existing strict technical thresholds."""
import argparse,json,hashlib,re,subprocess,statistics,os
from pathlib import Path
from nz_glossy_decoded_qa import verify_controls

MOTOR='reel-skills-glossy-space'
FRAMES=540
BRANCH='refs/heads/test/dot-glossy-space-native-v3-20270102'
REQUEST='unit-glossy-space-native-v3-20270102'
def require(ok):
 if not ok:raise ValueError('Glossy QA técnico bloqueado')
def run(args):return subprocess.check_output(args)
def validate_scope(r):
 require(type(r) is dict and r.get('motor')==MOTOR and r.get('estado')=='checked' and r.get('operacao')=='render' and type(r.get('frames')) is int and r['frames']==FRAMES and type(r.get('fps')) is int and r['fps']==60 and r.get('id')==REQUEST and r.get('peca')==REQUEST and r.get('parametros_normalizados')=={'deriva':'deriva-paralela'} and r.get('publicacao') is False and r.get('qa_artistico')=='PENDENTE')
def runner_scope():
 require(os.getenv('GITHUB_ACTIONS')=='true' and os.getenv('RUNNER_ENVIRONMENT')=='github-hosted' and os.getenv('RUNNER_OS')=='Linux' and os.getenv('GITHUB_REPOSITORY')=='Nickgames09/nz-animation-render' and os.getenv('GITHUB_REF')==BRANCH and os.getenv('GITHUB_RUN_ATTEMPT','1')=='1')
def main():
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--candidate',required=True,type=Path);ap.add_argument('--out',required=True,type=Path);a=ap.parse_args()
 runner_scope()
 v=a.candidate;o=a.out;receipt=o/'receipt.json'
 require(o.is_dir() and not o.is_symlink() and receipt.is_file() and not receipt.is_symlink())
 r=json.loads(receipt.read_bytes());validate_scope(r)
 from nz_geo_unified import require_render
 require_render(r)
 frames=FRAMES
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
 p=o/'glossy-controls.json';require(p.is_file() and not p.is_symlink());e=p.read_bytes();require(hashlib.sha256(e).hexdigest()==r['check_nativo_browser']['control_sha256'])
 hp=o/'native-hashes.txt';require(hp.is_file() and not hp.is_symlink());hashes_native=hp.read_text().splitlines();require(hashlib.sha256('\n'.join(hashes_native).encode()).hexdigest()==r['check_nativo_browser']['source_frame_list_sha256'])
 fullgate=subprocess.run(['ffmpeg','-hide_banner','-i',str(v),'-vf','freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10','-f','null','-'],capture_output=True,text=True)
 (o/'glossy-full-gate.log').write_text(fullgate.stderr);require(fullgate.returncode==0 and not re.search(r'freeze_start|black_start',fullgate.stderr))
 rgb=run(['ffmpeg','-v','error','-i',str(v),'-vf','scale=180:320:flags=neighbor,format=rgb24','-f','rawvideo','-'])
 decoded=verify_controls(rgb,json.loads(e),hashes_native,frames);del rgb
 crops=[b''.join(raw[i*n+y*180+8:i*n+y*180+172] for y in range(36,294)) for i in range(frames)]
 changed=st=mx=0
 for i in range(1,frames):
  if crops[i]!=crops[i-1]:changed+=1;st=0
  else:st+=1;mx=max(mx,st)
 require(changed>=530 and mx<=12)
 endpoint=[sum(abs(a0-b0) for a0,b0 in zip(crops[i],crops[i-30]))/len(crops[i]) for i in range(30,frames)]
 require(min(endpoint)>.05 and statistics.median(endpoint)>.3)
 glossy_roi={'moving_pairs':changed,'pairs':539,'max_static_frames':mx,'physical_endpoint_min':min(endpoint),'physical_endpoint_median':statistics.median(endpoint),'native_geometry_changed':r['check_nativo_browser']['geometry_changed'],**decoded}
 qa=dict(width=720,height=1280,frames=frames,unique=frames,fps=60,pts_maxerror=error,near=near,pairs=frames-1,color='BT709 TV',alerts=[],bytes=v.stat().st_size,sha256=hashlib.sha256(v.read_bytes()).hexdigest(),audio='mudo',glossy_roi=glossy_roi,config_sha256=r['config_sha256'],origin_sha256=r['origem_sha256_declarado'],derived_scene_sha256=r['sha256_fonte_adaptada'],native_source_frame_list_sha256=r['check_nativo_browser']['source_frame_list_sha256'])
 subprocess.run(['ffmpeg','-v','error','-i',str(v),'-vf','fps=2,scale=180:320,tile=6x4','-frames:v','1',str(o/'folha.jpg')],check=True)
 (o/'qa.json').write_text(json.dumps(qa,indent=2)+'\n')
 v.rename(o/'review.mp4')
 r.update(estado='rendered',qa_tecnico='PASS',qa_artistico='PENDENTE',publicacao=False,render_executado=True,review_mp4_sha256=qa['sha256'],audio='mudo',master=False)
 receipt.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__':main()
