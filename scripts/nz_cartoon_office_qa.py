"""Runner-only Cartoon capture-once media QA. Source-only tests exercise pure validators; no local FFmpeg."""
import argparse,json,hashlib,math,os,re,subprocess,sys
from pathlib import Path
import nz_cartoon_explainer_fixture as fixture
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'gateway-out';WORK=ROOT/'unified-work';N=576;FPS=60;WIDTH=720;HEIGHT=1280;MAX_REVIEW=5_000_000
VIDEO_FILTER='scale=720:1280:in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p,colorspace=ispace=bt709:iprimaries=bt709:itrc=iec61966-2-1:irange=tv:space=bt709:primaries=bt709:trc=bt709:range=tv:format=yuv420p,sidedata=mode=delete:type=ICC_PROFILE'

def require(ok,msg='Cartoon QA blocked'):
 if not ok:raise ValueError(msg)
def probe_contract(probe,pts):
 require(type(probe)is dict and type(probe.get('streams'))is list and len(probe['streams'])==1);s=probe['streams'][0]
 require(s['codec_type']=='video' and s['codec_name']=='h264' and s['width']==WIDTH and s['height']==HEIGHT and s['r_frame_rate']==s['avg_frame_rate']=='60/1' and s['pix_fmt']=='yuv420p' and int(s['nb_frames'])==N)
 require(s.get('color_range')=='tv' and all(s.get(k)=='bt709' for k in ('color_space','color_primaries','color_transfer')))
 require(abs(float(probe['format']['duration'])-9.6)<=1e-6 and type(pts)is list and len(pts)==N)
 times=[float(x['best_effort_timestamp_time']) for x in pts];require(all(math.isfinite(v) for v in times));err=max(abs(v-i/FPS) for i,v in enumerate(times));require(err<=1e-6);return err

def md5_contract(raw):
 lines=[l.rsplit(',',1)[-1].strip() for l in raw.splitlines() if l and not l.startswith('#')];require(len(lines)==len(set(lines))==N and all(re.fullmatch(r'[a-f0-9]{32}',h) for h in lines));return hashlib.sha256('\n'.join(lines).encode()).hexdigest()
def gate_contract(log):
 require(type(log)is str and not re.search(r'freeze_start|black_start',log) and 'frame=' in log,'decode freeze/black or missing decode evidence')
def roi_contract(raw):
 n=180*320;require(type(raw)is bytes and len(raw)==N*n);changed=run=longest=0;regions=[];view=memoryview(raw)
 # Physical actor+prop stage, not captions or moving sky. Compare rows efficiently without manufacturing frames.
 for i in range(N):
  start=i*n;regions.append(b''.join(view[start+y*180+10:start+y*180+172] for y in range(87,221)))
 for a,b in zip(regions,regions[1:]):
  if a==b:run+=1;longest=max(longest,run)
  else:changed+=1;run=0
 require(changed>=550 and longest<30,'decoded actor ROI blocked');return {'changed':changed,'pairs':N-1,'max_static':longest}
def run(args):return subprocess.check_output(args,stderr=subprocess.PIPE)
def filehash(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def metadata_for_video(p,name,out):
 require(p.is_file() and not p.is_symlink() and 0<p.stat().st_size);size=p.stat().st_size
 if name=='review':require(size<=MAX_REVIEW,'mobile review too large')
 probe=json.loads(run(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(p)]));pts=json.loads(run(['ffprobe','-v','error','-select_streams','v:0','-show_frames','-show_entries','frame=best_effort_timestamp_time','-of','json',str(p)]))['frames'];err=probe_contract(probe,pts)
 (out/f'cartoon-{name}-probe.json').write_bytes(fixture.canonical(probe));(out/f'cartoon-{name}-pts.json').write_bytes(fixture.canonical(pts));md5=run(['ffmpeg','-v','error','-nostdin','-xerror','-i',str(p),'-map','0:v:0','-an','-f','framemd5','-']).decode();(out/f'cartoon-{name}-decoded.md5').write_text(md5);mdhash=md5_contract(md5)
 logs={}
 for key,scale in [('full',''),('scaled','scale=180:320,')]:
  a=subprocess.run(['ffmpeg','-hide_banner','-nostdin','-xerror','-i',str(p),'-vf',scale+'freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10:pic_th=0.98','-an','-f','null','-'],capture_output=True,text=True);log=a.stderr;lp=out/f'cartoon-{name}-{key}-quality.log';lp.write_text(log);require(a.returncode==0);gate_contract(log);logs[key]=filehash(lp)
 roi=roi_contract(run(['ffmpeg','-v','error','-nostdin','-xerror','-i',str(p),'-vf','scale=180:320,format=gray','-an','-f','rawvideo','-']))
 return {'bytes':size,'sha256':filehash(p),'width':WIDTH,'height':HEIGHT,'frames':N,'unique':N,'fps':60,'pts_maxerror':err,'color':'BT709 TV','audio':'mudo','decoded_frame_list_sha256':mdhash,'quality_log_sha256':logs,'decoded_roi':roi,'freeze_ge_0_5s':False,'black_ge_0_15s':False}

def range_metrics(ref,actual,limit):
 require(type(ref)is bytes and type(actual)is bytes and len(ref)==len(actual)==WIDTH*HEIGHT,'range sample size');n=len(ref);one=sum(abs(a-b) for a,b in zip(ref,actual))/n;double=sum(abs(16+219*a/255-b) for a,b in zip(ref,actual))/n;require(one<limit and one<double/2,'numerical range comparison failed');return {'mean_error_expected':one,'mean_error_double_range':double}
def luma(args):return run(['ffmpeg','-v','error','-nostdin','-xerror',*args,'-frames:v','1','-pix_fmt','gray','-f','rawvideo','-'])
def check_range(master,review):
 checks=[]
 for i in (0,120,240,360,480):
  ref=luma(['-i',str(ROOT/'cartoon-frames'/f'f{i:04}.jpg'),'-vf',VIDEO_FILTER+',extractplanes=y']);m=luma(['-ss',str(i//60),'-i',str(master),'-vf','extractplanes=y']);v=luma(['-ss',str(i//60),'-i',str(review),'-vf','extractplanes=y']);checks.append({'frame':i,'source_to_master':range_metrics(ref,m,3.0),'master_to_review':range_metrics(m,v,3.5)})
 return checks

def preflight(root=ROOT):
 fixture.runner_context();out=root/'gateway-out';r=json.loads(fixture.read_regular(out/'receipt.json'));require(r.get('estado')=='checked' and r.get('operacao')=='render' and r.get('check_nativo') is True and r.get('render_executado') is False and r.get('publicacao') is False);fixture.verify_evidence_files(r,root,out);return r
def finish():
 r=preflight();source=OUT/'cartoon-source-quality.log';gate_contract(fixture.read_regular(source).decode(errors='strict'));m=WORK/'cartoon-master.mp4';v=WORK/'cartoon-review-candidate.mp4';require(not (OUT/'review.mp4').exists() and not (OUT/'qa.json').exists());master=metadata_for_video(m,'master',OUT);review=metadata_for_video(v,'review',OUT);ranges=check_range(m,v)
 # Only after all technical gates, make contact sheet for USER review; never infer artistic approval.
 subprocess.run(['ffmpeg','-v','error','-nostdin','-xerror','-y','-i',str(v),'-vf','fps=1,scale=180:320,tile=5x2','-frames:v','1',str(OUT/'cartoon-sheet.jpg')],check=True)
 require((OUT/'cartoon-sheet.jpg').is_file());b=r['check_nativo_browser'];qa={'motor':fixture.MOTOR,'status':'PASS','source_pin':fixture.PIN,'source_proof_commit':fixture.PROOF_COMMIT,'source_frame_list_sha256':b['source_frame_list_sha256'],'state_sha256':b['state_sha256'],'source_quality_log_sha256':filehash(source),'receipt_preencode_sha256':filehash(OUT/'receipt.json'),'config_sha256':r['config_sha256'],'source_sha256':r['sha256_fonte_adaptada'],'brief_sha256':r['sha256_brief_canonica'],'origin_sha256':r['origem_sha256_declarado'],'master_local_only':master,'review':review,'single_range_conversion_samples':ranges,'artistico':'PENDENTE','publicacao':False,'audio':'mudo'}
 (OUT/'qa.json').write_bytes(fixture.canonical(qa));v.rename(OUT/'review.mp4');require(filehash(OUT/'review.mp4')==review['sha256']);r.update(estado='rendered',qa_tecnico='PASS',qa_artistico='PENDENTE',publicacao=False,render_executado=True,review_mp4_sha256=review['sha256'],qa_sha256=filehash(OUT/'qa.json'),audio='mudo',master=False,can_export=False);(OUT/'receipt.json').write_bytes(fixture.canonical(r));print('Cartoon native capture-once decoded QA PASS; review only, art pending, no publication')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('phase',choices=('preflight','finish'));a=p.parse_args()
 try:preflight() if a.phase=='preflight' else finish()
 except (ValueError,KeyError,TypeError,OSError,subprocess.SubprocessError):raise SystemExit('CARTOON MEDIA QA BLOCKED')
