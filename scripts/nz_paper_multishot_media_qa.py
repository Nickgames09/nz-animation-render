"""Strict isolated runner proof media gate only. No local FFmpeg use."""
import json,math,hashlib,re,subprocess,sys
from pathlib import Path
import nz_paper_multishot_fixture as f
import nz_paper_multishot_runner as runner
ROOT=runner.ROOT;OUT=ROOT/'gateway-out';WORK=ROOT/'paper-work';N=1800
VF='scale=720:1280:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p,colorspace=ispace=bt709:iprimaries=bt709:itrc=iec61966-2-1:irange=tv:space=bt709:primaries=bt709:trc=bt709:range=tv:format=yuv420p,sidedata=mode=delete:type=ICC_PROFILE'
GATE='freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10:pic_th=0.98'
def gate(log):
 f.need('frame=' in log and not re.search(r'freeze_start|black_start',log),'strict freeze/black or missing log')
def run(a):return subprocess.check_output(a,stderr=subprocess.PIPE)
def probe_contract(p,pts):
 f.need(type(p.get('streams'))is list and len(p['streams'])==1);s=p['streams'][0]
 f.need(s['codec_type']=='video' and s['codec_name']=='h264' and s['width']==720 and s['height']==1280 and s['r_frame_rate']==s['avg_frame_rate']=='30/1' and s['pix_fmt']=='yuv420p' and int(s['nb_frames'])==N and s['color_range']=='tv' and all(s[k]=='bt709' for k in ('color_space','color_transfer','color_primaries')))
 f.need(abs(float(p['format']['duration'])-60)<=1e-6 and len(pts)==N);err=max(abs(float(x['best_effort_timestamp_time'])-i/30) for i,x in enumerate(pts));f.need(err<=1e-6);return err
def md5_contract(raw):
 v=[a.rsplit(',',1)[-1].strip() for a in raw.splitlines() if a and not a.startswith('#')];f.need(len(v)==len(set(v))==N and all(re.fullmatch('[a-f0-9]{32}',s) for s in v));return f.digest('\n'.join(v).encode())
def decode_gate(p,key):
 a=subprocess.run(['ffmpeg','-hide_banner','-nostdin','-xerror','-i',str(p),'-vf',key[1]+GATE,'-an','-f','null','-'],capture_output=True,text=True);g=a.stderr;lp=OUT/(key[0]+'.log');lp.write_text(g);f.need(a.returncode==0);gate(g);return f.digest(lp.read_bytes())
def decoded(p,name):
 size=p.stat().st_size;f.need(0<size and (name!='review' or size<=5_000_000))
 probe=json.loads(run(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(p)]));pts=json.loads(run(['ffprobe','-v','error','-select_streams','v:0','-show_frames','-show_entries','frame=best_effort_timestamp_time','-of','json',str(p)]))['frames'];e=probe_contract(probe,pts)
 raw=run(['ffmpeg','-v','error','-nostdin','-xerror','-i',str(p),'-an','-f','framemd5','-']).decode();md=md5_contract(raw)
 (OUT/f'paper-{name}-probe.json').write_bytes(f.canonical(probe));(OUT/f'paper-{name}-pts.json').write_bytes(f.canonical(pts));(OUT/f'paper-{name}-decoded.md5').write_text(raw)
 logs={}
 for k,flt in [('full',''),('scaled','scale=180:320,'),('lane-a','scale=180:320,crop=70:202:20:48,'),('lane-b','scale=180:320,crop=64:202:106:48,')]:
  logs[k]=decode_gate(p,(f'paper-{name}-{k}',flt))
 return {'bytes':size,'sha256':file_sha(p),'decoded_unique':N,'pts_error':e,'logs':logs,'decoded_hash_sha256':md,'fps':30,'color':'BT709 TV','audio':'mudo'}
def file_sha(p):
 with p.open('rb') as b:return hashlib.file_digest(b,'sha256').hexdigest()
def range_metrics(a,b,limit):
 f.need(len(a)==len(b)==720*1280);one=sum(abs(x-y) for x,y in zip(a,b))/len(a);twice=sum(abs(16+219*x/255-y) for x,y in zip(a,b))/len(a);f.need(one<limit and one<twice/2);return {'single':one,'double':twice}
def luma(args):return run(['ffmpeg','-v','error','-nostdin','-xerror',*args,'-frames:v','1','-pix_fmt','gray','-f','rawvideo','-'])
def preflight():
 r=json.loads(runner.read(OUT/'receipt.json'));f.need(r['estado']=='paper_native_checked' and r['can_export'] is False and r['render_executado'] is False and r['publicacao'] is False);runner.verify_native(r);return r
def finish():
 r=preflight();source={}
 for k in ('full','scaled','isolated-a','isolated-b'):
  p=OUT/('paper-source-'+k+'.log');g=runner.read(p).decode();gate(g);source[k]=file_sha(p)
 m=WORK/'master.mp4';rev=WORK/'review-candidate.mp4';f.need(not (OUT/'review.mp4').exists());master=decoded(m,'master');review=decoded(rev,'review')
 rng=[]
 for i in (0,360,720,1080,1440):
  a=luma(['-i',str(ROOT/'paper-frames'/f'f{i:04}.png'),'-vf',VF+',extractplanes=y']);b=luma(['-ss',str(i//30),'-i',str(m),'-vf','extractplanes=y']);c=luma(['-ss',str(i//30),'-i',str(rev),'-vf','extractplanes=y']);rng.append({'frame':i,'master':range_metrics(a,b,3),'review':range_metrics(b,c,3.5)})
 qa={'status':'PASS_ISOLATED_PROOF_ONLY','motor':f.MOTOR,'perfil':f.PROFILE,'piece_sha256':r['origem_sha256_declarado'],'manifest_sha256':r['manifest_sha256'],'source_sha256':r['source_sha256'],'native_frame_sha256':r['browser_native']['rgba_sha256'],'identity':r['identity'],'source_logs':source,'master_local_only':master,'review':review,'single_range_numeric':rng,'qa_artistico':'PENDENTE','publicacao':False}
 subprocess.run(['ffmpeg','-v','error','-nostdin','-xerror','-i',str(rev),'-vf','fps=1/5,scale=180:320,tile=4x3','-frames:v','1',str(OUT/'paper-sheet.jpg')],check=True)
 (OUT/'paper-qa.json').write_bytes(f.canonical(qa));rev.rename(OUT/'review.mp4');f.need(file_sha(OUT/'review.mp4')==review['sha256'])
 r.update(estado='paper_proof_review_ready',render_executado=True,qa_tecnico='PASS_ISOLATED_PROOF_ONLY',qa_artistico='PENDENTE',publicacao=False,can_export=False,master=False,review_mp4_sha256=review['sha256'],qa_sha256=file_sha(OUT/'paper-qa.json'));(OUT/'receipt.json').write_bytes(f.canonical(r))
if __name__=='__main__':
 if sys.argv[1:]==['preflight']:preflight()
 elif sys.argv[1:]==['finish']:finish()
 else:raise SystemExit('invalid phase')
