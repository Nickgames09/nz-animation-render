import pathlib as P,subprocess as S,hashlib,json,re,math,sys,os
from array import array
from pathlib import Path
N=540; FPS=60; OUT=Path('out'); sha=lambda b:hashlib.sha256(b).hexdigest()
def run(a):return S.check_output(a)
def require(v):
 if not v:raise ValueError('Flat Space proof rejected')
def unique(raw):
 h=[l.rsplit(',',1)[-1].strip() for l in raw.decode().splitlines() if l and not l.startswith('#')]
 require(len(h)==len(set(h))==N and all(re.fullmatch('[a-f0-9]{32}',x) for x in h));return h
def identity():
 branch='refs/heads/test/dot-animation-flat-space-standalone-v2-20270102';request='geo/proofs/standalone/unit-animation-flat-space-v2-20270102.json'
 require(os.environ.get('GITHUB_ACTIONS')=='true' and os.environ.get('RUNNER_ENVIRONMENT')=='github-hosted' and os.environ.get('GITHUB_REPOSITORY')=='Nickgames09/nz-animation-render' and os.environ.get('GITHUB_REF')==branch and os.environ.get('GITHUB_RUN_ATTEMPT','1')=='1')
 root=Path('../../..');r=root/request;raw=r.read_bytes();require(not r.is_symlink() and sha(raw)=='f3e45d19c2eea55618e3353b28216c1dae49f6d76a9c0ecc2222cbf0c958ecfe')
 head=run(['git','rev-parse','HEAD']).decode().strip();prev=run(['git','rev-parse','HEAD^']).decode().strip();require(head==os.environ.get('GITHUB_SHA') and prev==os.environ.get('PREVIOUS') and run(['git','diff','--name-status','--no-renames',prev,head]).decode().strip()=='A\t'+request)
 require(run(['git','rev-parse','HEAD:'+request]).decode().strip()=='fc50dda8f3867367eef2ce272b9199b283f23cfd')
 q=json.loads(raw);require(q=={'schema':1,'id':'unit-animation-flat-space-v2-20270102','style':'kurzgesagt','kind':'neutral-flat-body-calibration','frames':540,'fps':60,'publication':False})
 return head,sha(raw)
def bind_sources():
 names=['native-helper.js','timeline.mjs','scene.html','scene.mjs','render.mjs','verify.py','qa.py','encode.sh','test.mjs','test_qa.py','package.json','package-lock.json','LICENSE-MIT.txt']
 source={}
 for name in names:
  p=Path(name);b=p.read_bytes();require(not p.is_symlink());rel='engines/standalone/animation-flat-space-calibration/'+name
  blob=hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest();require(run(['git','rev-parse','HEAD:'+rel]).decode().strip()==blob)
  source[name]=sha(b)
 return source
def source():
 h=(OUT/'native-hashes.txt').read_text().splitlines();n=json.loads((OUT/'native.json').read_bytes());require(len(h)==len(set(h))==N and sha('\n'.join(h).encode())==n['hashList'] and n['unique']==n['rawUnique']==n['frames']==N and n['exact']=={str(i):True for i in [0,179,359,539]} and len(n['roi'])==17 and all(all(x>.004 for x in z['ratios']) for z in n['roi']))
 fs=sorted((OUT/'frames').glob('f*.jpg'));require([x.name for x in fs]==[f'f{i:04d}.jpg' for i in range(N)] and all(not f.is_symlink() and sha(f.read_bytes())==v for f,v in zip(fs,h)))
 return {'native_sha256':sha((OUT/'native.json').read_bytes()),'native_hash_list_sha256':sha((OUT/'native-hashes.txt').read_bytes())}
def gate(log):
 raw=log.read_bytes();require(raw and not re.search(rb'freeze_start|black_start',raw) and re.search(rb'frame= *540(?:\s|$)',raw));return sha(raw)
def source_after():
 result=source();result['converted_sha256']=sha((OUT/'source.md5').read_bytes());unique((OUT/'source.md5').read_bytes())
 for k in ['source-full','source-scaled']:result[k]=gate(OUT/(k+'.log'))
 return result
def roi(video):
 windows=[(i*30,i*30+45) for i in range(17)];frames=sorted({f for w in windows for f in w});sel='select='+'+'.join('eq(n\\,%d)'%i for i in frames)
 raw=run(['ffmpeg','-v','error','-i',str(video),'-an','-vf',sel,'-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','-'])
 stride=720*1280*3;require(len(raw)==stride*len(frames));cache={};areas=[1e9,1e9];errors=[0.,0.]
 for t,i in enumerate(frames):
  a=2*math.pi*i/N;b=.7-2*math.pi*1.2*i/N;targets=[(360+220*math.cos(a),320+165*math.sin(a)),(360+215*math.cos(b),960+174*math.sin(b))]
  mm=[]
  for k in range(2):
   offset=t*stride+k*640*720*3;d=memoryview(raw)[offset:offset+640*720*3];mask=bytearray(640*720);sx=sy=n=0
   for j in range(0,len(d),3):
    r,g,b=d[j:j+3];v=(r>g+18 and g>b+10 and r>130 and g>80) if k else (g>r+8 and g>b+8 and g>90 and r<210)
    if v:
     idx=j//3;mask[idx]=1;sx+=idx%720;sy+=idx//720+k*640;n+=1
   require(n>1000);err=math.hypot(sx/n-targets[k][0],sy/n-targets[k][1]);require(err<90);areas[k]=min(areas[k],n);errors[k]=max(errors[k],err);mm.append(mask)
  cache[i]=mm
 result=[]
 for a,b in windows:
  ratios=[sum(x!=y for x,y in zip(cache[a][k],cache[b][k]))/(720*640) for k in range(2)]
  require(min(ratios)>.004);result.append({'start':a,'end':b,'ratios':ratios})
 return {'windows':result,'minArea':areas,'maxCentroidError':errors}
def main():
 head,req=identity();stage=sys.argv[1]
 if stage=='source':
  (OUT/'source-receipt.json').write_text(json.dumps({'head':head,'request':req,'source_hashes':bind_sources(),**source_after()}));return
 require(stage=='qa');e={'head':head,'request':req,'source_hashes':bind_sources(),**source_after()};require(e==json.loads((OUT/'source-receipt.json').read_bytes()))
 v=OUT/'candidate.mp4';require(v.is_file() and not v.is_symlink() and 0<v.stat().st_size<=int(4.5*1024*1024))
 q=json.loads(run(['ffprobe','-v','error','-show_streams','-show_format','-show_frames','-of','json',str(v)]));require(len(q['streams'])==1);s=q['streams'][0]
 require(s['codec_type']=='video' and (s['width'],s['height'],s['r_frame_rate'],s['avg_frame_rate'],s['nb_frames'],s['color_space'],s['color_transfer'],s['color_primaries'],s['color_range'],s['pix_fmt'])==(720,1280,'60/1','60/1','540','bt709','bt709','bt709','tv','yuv420p'))
 pts=[float(f['best_effort_timestamp_time']) for f in q['frames']];require(len(pts)==N and max(abs(t-i/FPS) for i,t in enumerate(pts))<=1e-6 and abs(float(q['format']['duration'])-9)<.001)
 unique(run(['ffmpeg','-v','error','-i',str(v),'-map','0:v','-f','framemd5','-']))
 for k,sc in [('decoded-full',''),('decoded-scaled','scale=180:320,')]:
  f=OUT/(k+'.log');p=S.run(['ffmpeg','-hide_banner','-nostdin','-xerror','-i',str(v),'-vf',sc+'freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10:pic_th=0.98','-an','-f','null','-'],capture_output=True);f.write_bytes(p.stderr);require(p.returncode==0);e[k]=gate(f)
 result=roi(v);(OUT/'roi.json').write_text(json.dumps(result))
 S.run(['ffmpeg','-v','error','-i',str(v),'-vf','fps=1,scale=216:384,tile=3x3','-frames:v','1',str(OUT/'folha.jpg')],check=True)
 (OUT/'receipt.json').write_text(json.dumps({'schema':1,'motor':'kurzgesagt','technique':'Original generic MIT SVG planet helper -> Canvas; no full native timeline/style claim','source_pin':'e225238a715e5533c0c8f1579eb159a2b849760a','historical_run':53105148496,'frames':N,'fps':FPS,'unique':N,'color':'BT709 TV','audio':'mudo','sha256':sha(v.read_bytes()),'evidence':e,'qa_tecnico':'PASS_ISOLATED_PROOF_ONLY','proof_only':True,'gateway_ready':False,'publication':False,'qa_artistico':'PENDENTE'}))
 v.rename(OUT/'review.mp4')
if __name__=='__main__':main()
