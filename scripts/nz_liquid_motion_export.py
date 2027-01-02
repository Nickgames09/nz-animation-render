"""Runner-only export guard preserving historical Liquid Motion cadence and perceptual gates."""
import argparse,hashlib,json,math,re,statistics,subprocess,os
from fractions import Fraction
from pathlib import Path
import nz_liquid_motion_fixture as f
def require(ok,why='Liquid export blocked'):
 if not ok:raise ValueError(why)
def run(*a):return subprocess.check_output(a,text=True)
def metrics(raw):
 size=180*320;require(len(raw)==size*540,'Motion sample')
 def metric(step):
  d=[]
  for i in range(step,540,step):
   a=raw[(i-step)*size:i*size-(step-1)*size];b=raw[i*size:(i+1)*size]
   d.append(sum(abs(x-y) for x,y in zip(a,b))/size)
  tail=d[-(60//step):]
  return {"pairs":len(d),"median_luma_delta":statistics.median(d),"near_fraction_lt_0_25":sum(x<.25 for x in d)/len(d),"tail_1s_median":statistics.median(tail),"tail_1s_near_fraction":sum(x<.25 for x in tail)/len(tail)}
 adjacent=metric(1);matched=metric(2)
 require(matched["median_luma_delta"]>=.25 and matched["near_fraction_lt_0_25"]<=.70 and matched["tail_1s_median"]>=.30 and matched["tail_1s_near_fraction"]<=.70,"Perceptual motion gate including final second")
 return adjacent,matched
def bind(root,r,receipt):
 import nz_geo_unified as uni
 uni.require_render(r)
 stage=root/'liquid-motion-stage';require(stage.is_dir() and not stage.is_symlink())
 data={};src=f.originals(root)
 for p in stage.iterdir():require(p.is_file() and not p.is_symlink());data[p.name]=p.read_bytes()
 x=f.decode(data['request.json']);base,_=f.build(x,src);meta={'git_commit','request_sha256','history_entries','invalid_history_entries','edicao'}
 old={k:r[k] for k in set(base)|meta};old['estado']=base['estado'];f.check_bundle(old,data,src);f.gateway_metadata(x,old,receipt)
 nz=root/'kit/nz'
 for n,k in [('story.js','sha256_fonte_adaptada'),('warmup.js','warmup_sha256'),('index.html','index_sha256'),('brief.js','runtime_brief_sha256')]:
  p=nz/n;require(p.is_file() and not p.is_symlink() and f.digest(p.read_bytes())==r[k])
 for n,h in f.LOCK.items():
  p=root/'kit'/n;require(p.is_file() and not p.is_symlink() and f.digest(p.read_bytes())==h)
 return r['check_nativo_browser']['physical']
def main():
 a=argparse.ArgumentParser();a.add_argument('--candidate',type=Path);a.add_argument('--ready',action='store_true');a=a.parse_args()
 require(os.getenv('GITHUB_ACTIONS')=='true' and os.getenv('RUNNER_ENVIRONMENT')=='github-hosted' and os.getenv('RUNNER_OS')=='Linux' and os.getenv('GITHUB_REPOSITORY')=='Nickgames09/nz-animation-render','Runner only')
 root=f.ROOT;out=root/'gateway-out';receipt=out/'receipt.json';r=json.loads(receipt.read_bytes());q=bind(root,r,receipt)
 if a.ready:require(a.candidate is None);return
 mp=a.candidate;require(mp is not None and mp.is_file() and not mp.is_symlink() and mp.resolve()==(root/'liquid-motion-work/candidate.mp4').resolve() and mp.stat().st_size<=5000000)
 require(q["poses"]==540 and q["fps"]==60 and q["unique_seeks"]==8 and q["deterministic"] is True and q["exact_rounds"]==2 and q["warmup_frames"]==16,"Native seek gate")
 require(q["camera_error"]==0 and q["uniform_error"]<=1e-8 and q["max_audit_volume_error"]<.03 and q["max_world_step"]<.25 and all(d>.35 for d in q["world_travel_per_second"]) and q["contact_components"][:3]==[5,1,1] and q["contact_components"][3]>=4 and q["source_raster"]==[360,640],"Liquid physical/volume/contact gate")
 p=json.loads(run("ffprobe","-v","error","-show_streams","-show_format","-show_frames","-of","json",str(mp)));require(len(p["streams"])==1,"Video only")
 v=p["streams"][0];require(v["codec_type"]=="video" and (v["width"],v["height"])==(720,1280),"Size")
 require(Fraction(v["avg_frame_rate"])==60 and Fraction(v["r_frame_rate"])==60 and int(v["nb_frames"])==540,"CFR")
 require(all(v.get(k)=="bt709" for k in ("color_space","color_transfer","color_primaries")) and v.get("color_range")=="tv" and v.get("pix_fmt")=="yuv420p","BT709")
 pts=[float(f["best_effort_timestamp_time"]) for f in p["frames"] if f["media_type"]=="video"];e=max(abs(t-i/60) for i,t in enumerate(pts));duration_measured=float(p["format"]["duration"]);duration_expected=r["frames"]/r["fps"]
 require(len(pts)==540 and e<=1e-5 and abs(duration_measured-duration_expected)<.002,"PTS/duration")
 md5=[line.split(",")[-1].strip() for line in run("ffmpeg","-v","error","-i",str(mp),"-map","0:v:0","-f","framemd5","-").splitlines() if not line.startswith("#")];require(len(md5)==540 and len(set(md5))==540,"Decoded duplicates")
 motion=subprocess.run(["ffmpeg","-hide_banner","-nostats","-i",str(mp),"-vf","blackdetect=d=0.15:pix_th=0.1,freezedetect=n=-60dB:d=0.65","-an","-f","null","-"],capture_output=True,text=True,check=True).stderr
 (out/"motion.log").write_text(motion);require("black_start:" not in motion and "freeze_start:" not in motion,"Black/freeze")
 strict=subprocess.run(["ffmpeg","-hide_banner","-nostats","-i",str(mp),"-vf","blackdetect=d=0.15:pix_th=0.1,freezedetect=n=-50dB:d=0.5","-an","-f","null","-"],capture_output=True,text=True,check=True).stderr
 (out/"strict-motion.log").write_text(strict);require("black_start:" not in strict and "freeze_start:" not in strict,"Strict black/freeze")
 native=re.search(r"540/540 frames\s+(\d+)s",(out/"render.log").read_text());require(native,"Capture count missing")
 raw=subprocess.check_output(["ffmpeg","-v","error","-i",str(mp),"-vf","scale=180:320:flags=area,format=gray","-f","rawvideo","-"]);size=180*320;require(len(raw)==size*540,"Motion sample")
 
 adjacent,matched=metrics(raw)
 evidence={"duration":duration_measured,"duration_expected":duration_expected,"estado":"rendered_review","qa_tecnico":"PASS","qa_artistico":"PENDENTE","publicacao":False,"render_sha256":hashlib.sha256(mp.read_bytes()).hexdigest(),"native_frames":540,"decoded_unique":540,"max_pts_error":e,"size":[720,1280],"color":"BT.709","render_seconds":int(native.group(1)),"black_or_freeze":False,"motion_adjacent_60":adjacent,"motion_matched_30":matched,"state_sha256":r['check_nativo_browser']['state_sha256'],"source_sha256":r['sha256_fonte_adaptada'],"origin_sha256":r['origem_sha256_declarado']}
 subprocess.run(['ffmpeg','-v','error','-i',str(mp),'-vf','fps=2,scale=180:320,tile=6x3','-frames:v','1',str(out/'folha.jpg')],check=True)
 (out/'qa.json').write_bytes(f.canonical(evidence));mp.rename(out/'review.mp4')
 r.update(estado='rendered',qa_tecnico='PASS',qa_artistico='PENDENTE',publicacao=False,render_executado=True,review_mp4_sha256=evidence['render_sha256'],audio='mudo',master=False)
 receipt.write_bytes(f.canonical(r))
if __name__=='__main__':main()
