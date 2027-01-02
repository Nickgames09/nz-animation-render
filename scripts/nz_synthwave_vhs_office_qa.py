"""Dedicated VHS-only decoded QA; exact existing strict technical thresholds."""
import argparse,json,hashlib,re,subprocess,statistics,os
from pathlib import Path
from nz_synthwave_vhs_decoded_qa import verify_controls,verify_roi,perceptual

MOTOR='reel-skills-synthwave-vhs'
FRAMES=540
BRANCH='refs/heads/test/dot-synthwave-vhs-native-20270102'
REQUEST='unit-synthwave-vhs-native-20270102'
REQUEST_PATH=Path('geo/gateway/inbox')/(REQUEST+'.json')
REQUEST_SHA='b626dd1e06f88e1f910ccd061dd61301efd6748765e881d11c1dc3fcddc14bdb'
REQUEST_BLOB='6494ed60aa4250e26d1a22c15f7ac9db77eed1c1'
def sha(b):return hashlib.sha256(b).hexdigest()
def regular(p):
 require(p.is_file() and not p.is_symlink() and p.resolve()==p.absolute());return p.read_bytes()
def unique_md5(raw):
 h=[l.rsplit(',',1)[-1].strip() for l in raw.splitlines() if l and not l.startswith('#')]
 require(len(h)==len(set(h))==FRAMES and all(re.fullmatch(r'[0-9a-f]{32}',z) for z in h));return h
def validate_identity(r):
 validate_scope(r);runner_scope()
 from nz_synthwave_vhs_fixture import decode,canonical
 raw=regular(REQUEST_PATH);x=decode(raw)
 head=run(['git','rev-parse','HEAD']).decode().strip()
 require(re.fullmatch(r'[0-9a-f]{40}',head) and head==r.get('git_commit')==os.getenv('GITHUB_SHA'))
 require(run(['git','rev-parse','HEAD:'+str(REQUEST_PATH)]).decode().strip()==REQUEST_BLOB)
 require(sha(raw)==REQUEST_SHA==r.get('request_sha256'))
 require(x['pedido']['id']==x['pedido']['peca']==REQUEST and x['operacao']=='render' and x['peca']['parametros']=={'perfil':'direita'})
 require(x['origem_sha256']==sha(canonical(x['peca']))==r.get('origem_sha256_declarado')==r.get('sha256_peca_canonica'))
 require(r.get('modo')=='prova' and r.get('render_executado') is False and r.get('master') is False and r.get('audio')=='mudo')
def source_evidence(o,r):
 names=('vhs-source-full-gate.log','vhs-source-gate.log','vhs-source-decoded.md5')
 b={name:regular(o/name) for name in names}
 for name in names[:2]:
  require(b[name] and not re.search(rb'freeze_start|black_start',b[name]) and re.search(rb'frame= *'+str(FRAMES).encode()+rb'(?:\s|$)',b[name]))
 h=unique_md5(b[names[2]].decode())
 return {'frames':len(h),'unique':len(set(h)),'strict_full':'PASS','strict_scaled':'PASS','files_sha256':{k:sha(v) for k,v in b.items()},'native_source_frame_list_sha256':r['check_nativo_browser']['source_frame_list_sha256'],'request_sha256':r['request_sha256'],'git_commit':r['git_commit'],'origin_sha256':r['origem_sha256_declarado']}

def require(ok):
 if not ok:raise ValueError('VHS QA técnico bloqueado')
def run(args):return subprocess.check_output(args)
def validate_scope(r):
 require(type(r) is dict and r.get('motor')==MOTOR and r.get('estado')=='checked' and r.get('operacao')=='render' and type(r.get('frames')) is int and r['frames']==FRAMES and type(r.get('fps')) is int and r['fps']==60 and r.get('id')==REQUEST and r.get('peca')==REQUEST and r.get('parametros_normalizados')=={'perfil':'direita'} and r.get('publicacao') is False and r.get('qa_artistico')=='PENDENTE')
def runner_scope():
 require(os.getenv('GITHUB_ACTIONS')=='true' and os.getenv('RUNNER_ENVIRONMENT')=='github-hosted' and os.getenv('RUNNER_OS')=='Linux' and os.getenv('GITHUB_REPOSITORY')=='Nickgames09/nz-animation-render' and os.getenv('GITHUB_REF')==BRANCH and os.getenv('GITHUB_RUN_ATTEMPT','1')=='1')
def main():
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--candidate',required=True,type=Path);ap.add_argument('--out',required=True,type=Path);a=ap.parse_args()
 runner_scope()
 v=a.candidate;o=a.out;receipt=o/'receipt.json'
 require(o.is_dir() and not o.is_symlink() and receipt.is_file() and not receipt.is_symlink())
 r=json.loads(receipt.read_bytes());validate_identity(r)
 source=source_evidence(o,r);require(source==r.get('source_evidence'))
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
 hashes=unique_md5(md5)
 gate=subprocess.run(['ffmpeg','-hide_banner','-i',str(v),'-vf','scale=180:320,freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10:pic_th=0.98','-f','null','-'],capture_output=True,text=True)
 (o/'gate.log').write_text(gate.stderr);require(gate.returncode==0 and not re.search(r'freeze_start|black_start',gate.stderr))
 raw=run(['ffmpeg','-v','error','-i',str(v),'-vf','scale=180:320,format=gray','-f','rawvideo','-']);n=180*320;require(len(raw)==frames*n)
 near=0
 for i in range(1,frames):
  d=[abs(x-y) for x,y in zip(raw[(i-1)*n:i*n],raw[i*n:(i+1)*n])]
  near+=sum(d)/n<=.2 and sum(x>5 for x in d)/n<=.005
 p=o/'vhs-controls.json';require(p.is_file() and not p.is_symlink());e=p.read_bytes();require(hashlib.sha256(e).hexdigest()==r['check_nativo_browser']['control_sha256'])
 hp=o/'native-hashes.txt';require(hp.is_file() and not hp.is_symlink());hashes_native=hp.read_text().splitlines();require(hashlib.sha256('\n'.join(hashes_native).encode()).hexdigest()==r['check_nativo_browser']['source_frame_list_sha256'])
 physical=regular(o/'vhs-physical-hashes.txt').decode().splitlines();require(len(physical)==len(set(physical))==FRAMES and all(re.fullmatch(r'[0-9a-f]{64}',h) for h in physical));require(sha('\n'.join(physical).encode())==r['check_nativo_browser']['physical_frame_list_sha256'])
 fullgate=subprocess.run(['ffmpeg','-hide_banner','-i',str(v),'-vf','freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10','-f','null','-'],capture_output=True,text=True)
 (o/'vhs-full-gate.log').write_text(fullgate.stderr);require(fullgate.returncode==0 and not re.search(r'freeze_start|black_start',fullgate.stderr))
 rgb=run(['ffmpeg','-v','error','-i',str(v),'-vf','scale=180:320:flags=neighbor,format=rgb24','-f','rawvideo','-'])
 decoded=verify_controls(rgb,json.loads(e),hashes_native,frames);del rgb
 cp=o/'vhs-centers.json';require(cp.is_file() and not cp.is_symlink());centers=cp.read_bytes();require(hashlib.sha256(centers).hexdigest()==r['check_nativo_browser']['centers_sha256'])
 # Keep original historical full-resolution -60dB/.65 gate as well as current strict full/scaled -50dB/.5.
 historical=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',str(v),'-vf','blackdetect=d=0.15:pix_th=0.1,freezedetect=n=-60dB:d=0.65','-an','-f','null','-'],capture_output=True,text=True)
 (o/'vhs-historical-motion.log').write_text(historical.stderr);require(historical.returncode==0 and not re.search(r'freeze_start|black_start',historical.stderr))
 # Exact historical area downscale and matched-30 cadence metric, plus actual wheel ROI without HUD.
 area=run(['ffmpeg','-v','error','-i',str(v),'-vf','scale=180:320:flags=area,format=gray','-f','rawvideo','-']);require(len(area)==frames*n)
 crops=[area[i*n:(i+1)*n] for i in range(frames)];adjacent=perceptual(crops,1);matched=perceptual(crops,2);require(matched['median_luma_delta']>=.25 and matched['near_fraction_lt_0_25']<=.70)
 vhs_roi={**verify_roi(area,json.loads(centers),frames),**decoded,'native_geometry_changed':r['check_nativo_browser']['geometry_changed'],'historical_adjacent_60':adjacent,'historical_matched_30':matched}
 qa=dict(width=720,height=1280,frames=frames,unique=frames,fps=60,pts_maxerror=error,near=near,pairs=frames-1,color='BT709 TV',alerts=[],bytes=v.stat().st_size,sha256=hashlib.sha256(v.read_bytes()).hexdigest(),audio='mudo',vhs_roi=vhs_roi,config_sha256=r['config_sha256'],origin_sha256=r['origem_sha256_declarado'],derived_scene_sha256=r['sha256_fonte_adaptada'],native_source_frame_list_sha256=r['check_nativo_browser']['source_frame_list_sha256'],source_evidence=source,request_sha256=r['request_sha256'],git_commit=r['git_commit'],proof_only=True,gateway_ready=False,publication=False,physical_frame_list_sha256=r['check_nativo_browser']['physical_frame_list_sha256'])
 subprocess.run(['ffmpeg','-v','error','-i',str(v),'-vf','fps=2,scale=180:320,tile=6x4','-frames:v','1',str(o/'folha.jpg')],check=True)
 (o/'qa.json').write_text(json.dumps(qa,indent=2)+'\n')
 v.rename(o/'review.mp4')
 r.update(estado='rendered',qa_tecnico='PASS',qa_artistico='PENDENTE',publicacao=False,render_executado=True,review_mp4_sha256=qa['sha256'],audio='mudo',master=False,proof_only=True,gateway_ready=False,source_evidence=source)
 receipt.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__':main()
