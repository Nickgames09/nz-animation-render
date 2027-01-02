"""Runner-only source+review proof; no shared-office state."""
import argparse,json,hashlib,math,os,re,statistics,subprocess
from pathlib import Path
from prepare import require,verify_source,canonical,sha,runner_guard,KEYS
def run(*a):return subprocess.check_output(a)
def hashes(raw):
 a=[l.rsplit(',',1)[-1].strip() for l in raw.splitlines() if l and not l.startswith('#')]
 require(len(a)==len(set(a))==360 and all(re.fullmatch(r'[0-9a-f]{32}',x) for x in a));return a
def proof_flags(r):
 require(r.get('proof_only') is True and r.get('gateway_ready') is False,'standalone flags')
def same_parity_roi(raw):
 n=180*320;require(type(raw)is bytes and len(raw)==n*360,'same parity raw screen sample count')
 z=[b''.join(raw[i*n+y*180+8:i*n+y*180+172] for y in range(31,289)) for i in range(360)]
 d=[sum(abs(a-b) for a,b in zip(z[i-2],z[i]))/len(z[i]) for i in range(2,360)]
 w=[sum(d[i:i+15])/15 for i in range(344)];require(min(w)>.04,'same parity screen ROI')
 return dict(box=[8,31,172,289],same_parity_pairs=358,window_samples=344,window_min=min(w),window_median=statistics.median(w))
def converted_evidence(raw,e,gray):
 proof_flags(e);hashes(raw.decode())
 return dict(proof_only=True,gateway_ready=False,source_converted_unique=360,source_converted_md5_sha256=sha(raw),source_frame_list_sha256=e['source_frame_list_sha256'],source_roi_sha256=e['source_roi_sha256'],source_converted_same_parity_roi=same_parity_roi(gray),source_converted_gray_sha256=sha(gray))
def luma_rows(raw,width,height,keys):
 """RGB24 decode sample metric, identical weights and >40 bright cutoff to original Canvas."""
 require(type(raw)is bytes and type(width)is int and type(height)is int and width>0 and height>0 and len(raw)==width*height*3*len(keys),'decoded sample count')
 n=width*height;stride=n*3;rows=[]
 for j,f in enumerate(keys):
  b=raw[j*stride:(j+1)*stride];hist=[299*x+587*y+114*z for x,y,z in zip(b[0::3],b[1::3],b[2::3])]
  rows.append(dict(f=f,mean=sum(hist)/(1000*n),min=min(hist)/1000,max=max(hist)/1000,bright=sum(v>40000 for v in hist)/n))
 return rows
def native_luma_gate(rows,keys):
 require(type(rows)is list and len(rows)==len(keys) and [r['f'] for r in rows]==list(keys))
 for r in rows:
  require(all(type(r[k]) in (int,float) and math.isfinite(r[k]) for k in ('mean','min','max','bright')))
  require(40<=r['mean']<=255 and 0<=r['min']<=r['max']<=255 and r['max']-r['min']>=60 and .4<=r['bright']<=1,'additional decoded luma frame '+str(r['f']))
def sheet_metadata(p):
 require(p.is_file() and not p.is_symlink(),'sheet file');b=p.read_bytes()
 require(len(b)>4 and b[:2]==b'\xff\xd8' and b[-2:]==b'\xff\xd9','sheet JPEG')
 return dict(sheet_sha256=sha(b),sheet_bytes=len(b))
def gate_source_readback(stage,out):
 r,e=verify_source(stage);proof_flags(r);proof_flags(e)
 require(r['git_commit']==os.environ['GITHUB_SHA'] and (out/'source-evidence.json').read_bytes()==canonical(e) and (out/'receipt.json').read_bytes()==canonical(r))
 return r,e
def converted(stage,out):
 r,e=gate_source_readback(stage,out)
 for name in ('source-full-gate.log','source-scaled-gate.log'):require(not re.search('freeze_start|black_start',(out/name).read_text()))
 a=converted_evidence((out/'source-converted.md5').read_bytes(),e,Path('ps2-stage-encode-work/source-gray.raw').read_bytes())
 p=out/'source-converted-evidence.json';require(not p.exists());p.write_bytes(canonical(a))
def source(stage,out):
 r,e=verify_source(stage);proof_flags(r);proof_flags(e);require(r['git_commit']==os.environ['GITHUB_SHA'])
 (out/'source-evidence.json').write_bytes(canonical(e))
 for n in ('physical.json','frames.json','determinism.json','roi.json'):
  (out/('native-'+n)).write_bytes((stage/'out'/n).read_bytes())
 (out/'receipt.json').write_bytes(canonical(r))
def finish(stage,out,v):
 r,e=gate_source_readback(stage,out);conv=converted_evidence((out/'source-converted.md5').read_bytes(),e,Path('ps2-stage-encode-work/source-gray.raw').read_bytes());require((out/'source-converted-evidence.json').read_bytes()==canonical(conv),'converted source pre-encode evidence')
 require(v.is_file() and not v.is_symlink() and 0<v.stat().st_size<=5000000 and not (out/'review.mp4').exists())
 d=json.loads(run('ffprobe','-v','error','-show_streams','-show_format','-show_frames','-of','json',str(v)));require(len(d['streams'])==1);s=d['streams'][0]
 require(s['codec_type']=='video' and (s['width'],s['height'])==(720,1280) and s['r_frame_rate']==s['avg_frame_rate']=='30/1' and int(s['nb_frames'])==360 and s['color_range']=='tv' and all(s.get(k)=='bt709' for k in ('color_space','color_primaries','color_transfer')))
 pts=[float(f['best_effort_timestamp_time']) for f in d['frames'] if f['media_type']=='video'];require(len(pts)==360);err=max(abs(t-i/30) for i,t in enumerate(pts));require(err<=1e-6 and abs(float(d['format']['duration'])-12)<.002)
 select='+'.join('eq(n,'+str(f)+')' for f in KEYS);rgb=run('ffmpeg','-v','error','-nostdin','-xerror','-threads','1','-i',str(v),'-vf',"select='"+select+"',format=rgb24",'-fps_mode','passthrough','-pix_fmt','rgb24','-f','rawvideo','-');luma=luma_rows(rgb,720,1280,KEYS);native_luma_gate(luma,KEYS);(out/'decoded-native-luma.json').write_bytes(canonical(luma))
 decoded=run('ffmpeg','-v','error','-i',str(v),'-map','0:v','-f','framemd5','-');hashes(decoded.decode());(out/'decoded.md5').write_bytes(decoded);hashes((out/'source-converted.md5').read_text())
 for name in ('source-full-gate.log','source-scaled-gate.log'):require(not re.search('freeze_start|black_start',(out/name).read_text()))
 for name,f in [('decoded-historical','freezedetect=n=-50dB:d=0.8,blackdetect=d=0.25:pix_th=0.10'),('decoded-full','freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10'),('decoded-scaled','scale=180:320,freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10:pic_th=0.98')]:
  q=subprocess.run(['ffmpeg','-hide_banner','-nostdin','-xerror','-i',str(v),'-vf',f,'-an','-f','null','-'],capture_output=True,text=True);(out/(name+'-gate.log')).write_text(q.stderr);require(q.returncode==0 and not re.search('freeze_start|black_start',q.stderr))
 raw=run('ffmpeg','-v','error','-i',str(v),'-vf','scale=180:320:flags=area,format=gray','-f','rawvideo','-')
 decoded_roi=same_parity_roi(raw)
 report=dict(decoded_native_luma=luma,decoded_native_luma_sha256=sha((out/'decoded-native-luma.json').read_bytes()),source_converted_md5_sha256=conv['source_converted_md5_sha256'],source_converted_same_parity_roi=conv['source_converted_same_parity_roi'],source_converted_gray_sha256=conv['source_converted_gray_sha256'],frames=360,fps=30,width=720,height=1280,decoded_unique=360,source_converted_unique=360,pts_max_error=err,duration=12,color='BT709 TV',audio='mudo',black_freeze=False,decoded_physical_roi=decoded_roi,review_sha256=sha(v.read_bytes()),bytes=v.stat().st_size,**e)
 subprocess.run(['ffmpeg','-v','error','-i',str(v),'-vf','fps=1,scale=180:320,tile=4x3','-frames:v','1',str(out/'sheet.jpg')],check=True)
 report.update(sheet_metadata(out/'sheet.jpg'));v.rename(out/'review.mp4');(out/'qa.json').write_bytes(canonical(report));r.update(estado='rendered',render_executado=True,qa_tecnico='PASS',qa_artistico='PENDENTE',publicacao=False,proof_only=True,gateway_ready=False,sheet_sha256=report['sheet_sha256'],sheet_bytes=report['sheet_bytes'],decoded_native_luma_sha256=report['decoded_native_luma_sha256'],source_converted_md5_sha256=conv['source_converted_md5_sha256'],source_converted_gray_sha256=conv['source_converted_gray_sha256'],review_mp4_sha256=report['review_sha256'],source_frame_list_sha256=e['source_frame_list_sha256'],source_roi_sha256=e['source_roi_sha256'],evidence_sha256=sha((out/'qa.json').read_bytes()));(out/'receipt.json').write_bytes(canonical(r))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('op',choices=['source','converted','finish']);p.add_argument('--stage',required=True,type=Path);p.add_argument('--out',required=True,type=Path);p.add_argument('--video',type=Path);a=p.parse_args();runner_guard();source(a.stage,a.out) if a.op=='source' else converted(a.stage,a.out) if a.op=='converted' else finish(a.stage,a.out,a.video)
