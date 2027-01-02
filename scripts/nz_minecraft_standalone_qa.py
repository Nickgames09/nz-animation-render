"""Runner-only standalone Minecraft construction; no common gateway entry point."""
import argparse,json,re,subprocess,statistics
from pathlib import Path
from nz_minecraft_standalone import require,identity,regular,sha,native_evidence,FRAMES,originals,canonical
FRAMES=540
LUMA_FRAMES=(0,36,96,156,216,276,336,396,468,539)
def run(args):return subprocess.check_output(args)
def validate_identity(r):
 x,head=identity();native_evidence(r)
 require(r['git_commit']==head and r['origin_sha256']==x['data_sha256'] and r['params']==x['data'] and r['request_sha256']==sha(regular(Path('geo/proofs/standalone')/(x['id']+'.json'))))
 require({k:sha(v) for k,v in originals().items()}==r['source_hashes'])
def unique_md5(raw):
 h=[l.rsplit(',',1)[-1].strip() for l in raw.splitlines() if l and not l.startswith('#')]
 require(len(h)==len(set(h))==FRAMES and all(re.fullmatch('[a-f0-9]{32}',v) for v in h));return h
def read_hashes(o,r,path,k):
 h=regular(o/path).decode().splitlines();require(len(h)==len(set(h))==FRAMES and all(re.fullmatch('[a-f0-9]{64}',v) for v in h) and sha('\n'.join(h).encode())==r['native'][k]);return h
def source_evidence(o,r):
 names=('minecraft-source-full-gate.log','minecraft-source-gate.log','minecraft-source-decoded.md5')
 b={n:regular(o/n) for n in names}
 for n in names[:2]:require(b[n] and not re.search(rb'freeze_start|black_start',b[n]) and re.search(rb'frame= *'+str(FRAMES).encode()+rb'(?:\s|$)',b[n]))
 h=unique_md5(b[names[2]].decode());read_hashes(o,r,'native-hashes.txt','source_frame_list_sha256');read_hashes(o,r,'physical-hashes.txt','physical_frame_list_sha256')
 return {'frames':len(h),'unique':len(set(h)),'strict_full':'PASS','strict_scaled':'PASS','files_sha256':{k:sha(v) for k,v in b.items()},'native_source_frame_list_sha256':r['native']['source_frame_list_sha256'],'physical_frame_list_sha256':r['native']['physical_frame_list_sha256'],'request_sha256':r['request_sha256'],'git_commit':r['git_commit'],'origin_sha256':r['origin_sha256']}
def luma_gate(raw,o):
 n=180*320;require(len(raw)==n*FRAMES)
 rows=[]
 for f in LUMA_FRAMES:
  d=raw[f*n:(f+1)*n];rows.append(dict(f=f,mean=sum(d)/n,span=max(d)-min(d),bright=sum(x>40 for x in d)/n))
 failed=[q['f'] for q in rows if q['mean']<30 or q['span']<60 or q['bright']<.35]
 (o/'decoded-luma.log').write_text(json.dumps({'rows':rows,'failed':failed},indent=2)+'\n');require(not failed);return rows
def roi_gate(raw):
 n=180*320;require(len(raw)==n*FRAMES)
 crops=[b''.join(raw[i*n+y*180+10:i*n+y*180+170] for y in range(25,285)) for i in range(FRAMES)]
 def mad(a,b):return sum(abs(x-y) for x,y in zip(a,b))/len(a)
 adj=[mad(crops[i-1],crops[i]) for i in range(1,FRAMES)];matched=[mad(crops[i-2],crops[i]) for i in range(2,FRAMES)];lag=[mad(crops[i-30],crops[i]) for i in range(30,FRAMES)]
 require(sum(v>0 for v in adj)>=530 and min(lag)>.05 and statistics.median(matched)>=.25 and sum(v<.25 for v in matched)/len(matched)<=.70)
 return dict(changed=sum(v>0 for v in adj),lag30_min=min(lag),matched30_median=statistics.median(matched),matched30_low_fraction=sum(v<.25 for v in matched)/len(matched))
def controls_gate(raw,rows,hashes,frames=540,count=10):
 require(len(raw)==frames*180*320*3 and type(rows) is list and len(rows)==count)
 errors=[];seen=set()
 for q in rows:
  i,x,y=(q[k] for k in ('i','x','y'));require(type(i) is type(x) is type(y) is int and 0<=i<frames and 4<=x<=715 and 4<=y<=1275 and i not in seen);seen.add(i)
  require(q['baselineHash']==q['restoredHash']==hashes[i])
  footprint=q['footprint'];require(type(footprint) is list and len(footprint)==9 and {(z['x'],z['y']) for z in footprint}=={(xx,yy) for yy in range(y//4-1,y//4+2) for xx in range(x//4-1,x//4+2)})
  selected=[z for z in footprint if z.get('front') is not None and z['front']['i']==q['block']];require(len(selected)>=5)
  shades=['#ffffff','#d3dfc9','#9baebc','#72847a']
  for z in footprint:
   for hit in (z['front'],z['rear']):
    if hit is not None:require(type(hit['tone']) is int and 0<=hit['tone']<4 and hit['shade']==shades[hit['tone']] and type(hit['i']) is int and 0<=hit['i']<24 and type(hit['L']) is int and 0<=hit['L']<=3 and type(hit['actualRGB']) is list and len(hit['actualRGB'])==3 and all(type(v) in (int,float) and 0<=v<=1 for v in hit['actualRGB']))
  require(all(not z['rear'] or z['front']['L']!=z['rear']['L'] or z['front']['tone']!=z['rear']['tone'] for z in selected))
  a,b,c=(q[k] for k in ('before','hidden','after'));require(type(a) is type(b) is type(c) is list and len(a)==len(b)==len(c)==36 and a==c and all(type(z) is int and 0<=z<=255 for v in (a,b,c) for z in v))
  diff=[max(abs(a[j+k]-b[j+k]) for k in range(3)) for j in range(0,36,4)];require(sum(v>=8 for v in diff)==q['count']>=5 and max(diff)==q['peak']>=8)
  mean=[sum(a[k::4])/9 for k in range(3)];require(type(q['mean']) is list and len(q['mean'])==3 and all(abs(a-b)<1e-6 for a,b in zip(mean,q['mean'])) and all(z==255 for v in (a,b,c) for z in v[3::4]))
  at=((i*320+y//4)*180+x//4)*3;err=max(abs(a-b) for a,b in zip(raw[at:at+3],mean));require(err<=60);errors.append(err)
 return {'verified_controls':len(errors),'max_decoded_rgb_error':max(errors)}
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--candidate',required=True,type=Path);ap.add_argument('--out',required=True,type=Path);a=ap.parse_args();v,o=a.candidate,a.out;receipt=o/'receipt.json'
 r=json.loads(regular(receipt));validate_identity(r);source=source_evidence(o,r);require(source==r.get('source_evidence'))
 require(v.is_file() and not v.is_symlink() and 0<v.stat().st_size<=5242880 and not (o/'review.mp4').exists())
 p=json.loads(run(['ffprobe','-v','error','-show_streams','-show_format','-show_frames','-of','json',str(v)]));require(len(p['streams'])==1);s=p['streams'][0]
 require(s['codec_type']=='video' and (s['width'],s['height'])==(720,1280) and s['r_frame_rate']==s['avg_frame_rate']=='60/1' and int(s['nb_frames'])==FRAMES and s['color_range']=='tv' and all(s.get(k)=='bt709' for k in ('color_space','color_primaries','color_transfer')))
 pts=[float(f['best_effort_timestamp_time']) for f in p['frames'] if f['media_type']=='video'];require(len(pts)==FRAMES);err=max(abs(t-i/60) for i,t in enumerate(pts));require(err<=1e-6 and abs(float(p['format']['duration'])-FRAMES/60)<.002)
 unique_md5(run(['ffmpeg','-v','error','-i',str(v),'-map','0:v','-f','framemd5','-']).decode())
 for name,vf in [('full','freezedetect=n=-50dB:d=0.25,blackdetect=d=0.15:pix_th=0.1:pic_th=0.98'),('scaled','scale=180:320,freezedetect=n=-50dB:d=0.25,blackdetect=d=0.15:pix_th=0.1:pic_th=0.98')]:
  q=subprocess.run(['ffmpeg','-hide_banner','-nostdin','-xerror','-i',str(v),'-vf',vf,'-an','-f','null','-'],capture_output=True,text=True);(o/(name+'-gate.log')).write_text(q.stderr);require(q.returncode==0 and not re.search('freeze_start|black_start',q.stderr))
 raw=run(['ffmpeg','-v','error','-i',str(v),'-vf','scale=180:320,format=gray','-f','rawvideo','-']);luma=luma_gate(raw,o);roi=roi_gate(raw)
 cc=regular(o/'controls.json');require(sha(cc)==r['native']['controls_sha256']);rows=json.loads(cc);require([(a['i'],a['block'],a['x'],a['y']) for a in rows]==[(a['i'],a['selected'],a['x'],a['y']) for a in r['optical_plan']]);hashes=read_hashes(o,r,'native-hashes.txt','source_frame_list_sha256')
 rgb=run(['ffmpeg','-v','error','-i',str(v),'-vf','scale=180:320:flags=neighbor,format=rgb24','-f','rawvideo','-']);controls=controls_gate(rgb,rows,hashes)
 result=dict(frames=FRAMES,unique=FRAMES,fps=60,width=720,height=1280,color='BT709 TV',audio='mudo',pts_maxerror=err,luma=luma,roi=roi,controls=controls,source_evidence=source,sha256=sha(v.read_bytes()),bytes=v.stat().st_size,request_sha256=r['request_sha256'],git_commit=r['git_commit'],origin_sha256=r['origin_sha256'],proof_only=True,gateway_ready=False,publication=False)
 subprocess.run(['ffmpeg','-v','error','-i',str(v),'-vf','fps=2,scale=180:320,tile=6x4','-frames:v','1',str(o/'folha.jpg')],check=True)
 (o/'qa.json').write_text(json.dumps(result,indent=2)+'\n');v.rename(o/'review.mp4')
 r.update(estado='rendered',qa_tecnico='PASS',qa_artistico='PENDENTE',publicacao=False,render_executado=True,review_mp4_sha256=result['sha256'],audio='mudo',master=False,proof_only=True,gateway_ready=False,source_evidence=source);receipt.write_text(json.dumps(r,indent=2)+'\n')
if __name__=='__main__':main()
