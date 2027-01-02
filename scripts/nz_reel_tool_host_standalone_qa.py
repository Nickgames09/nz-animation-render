"""Independent standalone native Tool Host proof QA, no office gateway."""
import argparse,json,re,statistics,subprocess
from pathlib import Path
from nz_reel_tool_host_standalone import require,identity,regular,sha,native_evidence,originals,roi_gate,FRAMES,FPS
def run(args):return subprocess.check_output(args)
def validate_identity(r):
 x,head=identity();native_evidence(r)
 require(r['git_commit']==head and r['origin_sha256']==x['data_sha256'] and r['params']==x['data'] and r['request_sha256']==sha(regular((Path('geo/proofs/standalone')/(x['id']+'.json')).absolute())))
 require({k:sha(v) for k,v in originals().items()}==r['source_hashes'])
 for n,k in [('story.js','story_sha256'),('index.html','index_sha256'),('brief.js','runtime_brief_sha256'),('warmup.js','warmup_sha256')]:require(sha(regular((Path('kit/nz')/n).absolute()))==r[k])
def unique_md5(raw):
 h=[l.rsplit(',',1)[-1].strip() for l in raw.splitlines() if l and not l.startswith('#')]
 require(len(h)==len(set(h))==FRAMES and all(re.fullmatch('[a-f0-9]{32}',v) for v in h));return h
def read_hashes(o,r,path,key,unique=True):
 h=regular((o/path).absolute()).decode().splitlines()
 require(len(h)==FRAMES and (not unique or len(set(h))==FRAMES) and all(re.fullmatch('[a-f0-9]{64}',v) for v in h) and sha('\n'.join(h).encode())==r['native'][key]);return h
def verify_capture(o,r):
 h=read_hashes(o,r,'source-hashes.txt','source_frame_list_sha256')
 read_hashes(o,r,'host-roi-hashes.txt','host_roi_frame_list_sha256',unique=False)
 require(sha(regular((o/'physical-samples.json').absolute()))==r['native']['physical_samples_sha256'])
 physical=json.loads(run(['node','-e',"const fs=require('node:fs'),p=require('node:path');const {measure}=require(p.resolve(process.argv[1]));console.log(JSON.stringify(measure(JSON.parse(fs.readFileSync(process.argv[2])))));",'engines/standalone/reel-tool-host-calibration/measure.cjs',str(o/'physical-samples.json')]))
 require(physical==r['native']['physical'])
 frames=sorted(Path('tool-host-frames').glob('f*.jpg'));require([p.name for p in frames]==[f'f{i:04d}.jpg' for i in range(FRAMES)])
 require([sha(regular(p.absolute())) for p in frames]==h)
 return h
def source_evidence(o,r):
 names=('host-source-full-gate.log','host-source-scaled-gate.log','host-source-decoded.md5')
 b={n:regular((o/n).absolute()) for n in names}
 for n in names[:2]:require(b[n] and not re.search(rb'freeze_start|black_start',b[n]) and re.search(rb'frame= *'+str(FRAMES).encode()+rb'(?:\s|$)',b[n]))
 h=unique_md5(b[names[2]].decode());verify_capture(o,r)
 return dict(frames=len(h),unique=len(set(h)),strict_full='PASS',strict_scaled='PASS',files_sha256={k:sha(v) for k,v in b.items()},native_source_frame_list_sha256=r['native']['source_frame_list_sha256'],host_roi_frame_list_sha256=r['native']['host_roi_frame_list_sha256'],request_sha256=r['request_sha256'],git_commit=r['git_commit'],origin_sha256=r['origin_sha256'])
def mad(a,b):return sum(abs(x-y) for x,y in zip(a,b))/len(a)
def global_motion(raw):
 n=180*320;require(len(raw)==n*FRAMES)
 d=[mad(raw[(i-2)*n:(i-1)*n],raw[i*n:(i+1)*n]) for i in range(2,FRAMES,2)];tail=d[-30:]
 q=dict(median=statistics.median(d),near_fraction=sum(v<.25 for v in d)/len(d),tail_1s_median=statistics.median(tail),tail_1s_near_fraction=sum(v<.25 for v in tail)/len(tail),pairs=len(d))
 require(q['median']>=.25 and q['near_fraction']<=.70 and q['tail_1s_median']>=.30 and q['tail_1s_near_fraction']<=.70);return q
def host_motion(raw):
 n=125*75;require(len(raw)==n*FRAMES);rows=[]
 for card in range(3):
  ds=[]
  for i in range(2,FRAMES,2):
   if i//180!=card:continue
   u=(i%180)/60
   if not (.53<=u<=1.24 or 1.65<=u<=2.43):continue
   ds.append(mad(raw[(i-2)*n:(i-1)*n],raw[i*n:(i+1)*n]))
  rows.append(dict(median=statistics.median(ds),near_fraction=sum(v<.25 for v in ds)/len(ds),pairs=len(ds)))
 roi_gate(rows);return rows
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--candidate',required=True,type=Path);ap.add_argument('--out',required=True,type=Path);a=ap.parse_args();v,o=a.candidate.absolute(),a.out.absolute();receipt=o/'receipt.json'
 r=json.loads(regular(receipt));validate_identity(r);source=source_evidence(o,r);require(source==r.get('source_evidence'))
 review=o/'review.mp4';sheet=o/'folha.jpg';qa=o/'qa.json';tmp=o/'receipt.final.tmp'
 require(v.is_file() and not v.is_symlink() and 0<v.stat().st_size<=5000000 and all(not p.exists() and not p.is_symlink() for p in (review,sheet,qa,tmp)))
 p=json.loads(run(['ffprobe','-v','error','-show_streams','-show_format','-show_frames','-of','json',str(v)]));require(len(p['streams'])==1);s=p['streams'][0]
 require(s['codec_type']=='video' and (s['width'],s['height'])==(720,1280) and s['r_frame_rate']==s['avg_frame_rate']=='60/1' and int(s['nb_frames'])==FRAMES and s['color_range']=='tv' and all(s.get(k)=='bt709' for k in ('color_space','color_primaries','color_transfer')))
 pts=[float(f['best_effort_timestamp_time']) for f in p['frames'] if f['media_type']=='video'];require(len(pts)==FRAMES);err=max(abs(t-i/FPS) for i,t in enumerate(pts));require(err<=1e-6 and abs(float(p['format']['duration'])-9)<.002)
 md=run(['ffmpeg','-v','error','-i',str(v),'-map','0:v','-f','framemd5','-']);unique_md5(md.decode());(o/'host-decoded.md5').write_bytes(md)
 # Historical exact .65/-60dB and .15 black checks; also apply same threshold to scaled output.
 logs={}
 for name,vf in [('full','freezedetect=n=-60dB:d=0.65,blackdetect=d=0.15:pix_th=0.1'),('scaled','scale=180:320:flags=area,freezedetect=n=-60dB:d=0.65,blackdetect=d=0.15:pix_th=0.1')]:
  q=subprocess.run(['ffmpeg','-hide_banner','-nostdin','-xerror','-i',str(v),'-vf',vf,'-an','-f','null','-'],capture_output=True,text=True);lf=o/(name+'-gate.log');lf.write_text(q.stderr);require(q.returncode==0 and not re.search('freeze_start|black_start',q.stderr));logs[name]=sha(regular(lf))
 raw=run(['ffmpeg','-v','error','-i',str(v),'-vf','scale=180:320:flags=area,format=gray','-f','rawvideo','-']);global_roi=global_motion(raw);del raw
 raw=run(['ffmpeg','-v','error','-i',str(v),'-vf','crop=500:300:20:710,scale=125:75:flags=area,format=gray','-f','rawvideo','-']);host_roi=host_motion(raw);del raw
 result=dict(frames=FRAMES,unique=FRAMES,fps=FPS,width=720,height=1280,color='BT709 TV',audio='mudo',pts_maxerror=err,global_motion=global_roi,host_roi_motion=host_roi,source_evidence=source,decoded_md5_sha256=sha(md),decoded_gate_logs_sha256=logs,sha256=sha(regular(v)),bytes=v.stat().st_size,request_sha256=r['request_sha256'],git_commit=r['git_commit'],origin_sha256=r['origin_sha256'],proof_only=True,gateway_ready=False,publication=False)
 subprocess.run(['ffmpeg','-v','error','-i',str(v),'-vf','fps=2,scale=180:320,tile=6x3','-frames:v','1',str(sheet)],check=True)
 sb=regular(sheet);require(len(sb)>1000 and sb[:2]==b'\xff\xd8' and sb[-2:]==b'\xff\xd9' and sha(regular(v))==result['sha256']);result['sheet_sha256']=sha(sb)
 require(source_evidence(o,r)==source);qa.write_text(json.dumps(result,indent=2)+'\n');v.rename(review);require(sha(regular(review))==result['sha256'])
 r.update(estado='rendered',qa_tecnico='PASS',qa_artistico='PENDENTE',publicacao=False,render_executado=True,review_mp4_sha256=result['sha256'],review_sheet_sha256=result['sheet_sha256'],qa_sha256=sha(regular(qa)),audio='mudo',master=False,proof_only=True,gateway_ready=False,source_evidence=source)
 tmp.write_text(json.dumps(r,indent=2)+'\n');tmp.replace(receipt)
if __name__=='__main__':main()
