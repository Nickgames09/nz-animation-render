"""Gate the silent pilot after actual cloud render. No automatic artistic approval."""
import hashlib, json, math, subprocess, sys
from pathlib import Path
from preparar_geo_piloto import load_manifest
p=Path(sys.argv[1]); m=load_manifest(sys.argv[2])
def run(*a):return subprocess.check_output(a,text=True)
info=json.loads(run("ffprobe","-v","error","-show_streams","-show_format","-show_frames","-of","json",str(p)))
assert len(info["streams"])==1
v=info["streams"][0]; n=m["interval"]["frames"]
assert v["codec_type"]=="video" and (v["width"],v["height"])==(720,1280)
assert v["r_frame_rate"]=="30/1" and v["avg_frame_rate"]=="30/1" and int(v["nb_frames"])==n
assert all(v.get(k)=="bt709" for k in ("color_space","color_primaries","color_transfer"))
pts=[float(f["best_effort_timestamp_time"]) for f in info["frames"] if f["media_type"]=="video"]
assert len(pts)==n and max(abs(t-j/30) for j,t in enumerate(pts))<=1e-5
assert abs(float(info["format"]["duration"])-n/30)<.002
md5=[r.split(",")[-1].strip() for r in run("ffmpeg","-v","error","-i",str(p),"-map","0:v:0","-f","framemd5","-").splitlines() if not r.startswith("#")]
assert len(md5)==n and len(set(md5))==n
check=subprocess.run(["ffmpeg","-hide_banner","-nostats","-i",str(p),"-vf","blackdetect=d=0.15:pix_th=0.1,freezedetect=n=-60dB:d=0.65","-an","-f","null","-"],capture_output=True,text=True,check=True).stderr
(p.parent/"motion.log").write_text(check)
assert "black_start:" not in check and "freeze_start:" not in check
receipt={**m,"frames":n,"fps":30,"duration":n/30,"decoded_unique_frames":len(set(md5)),"max_pts_error":max(abs(t-j/30) for j,t in enumerate(pts)),"render_sha256":hashlib.sha256(p.read_bytes()).hexdigest(),"size":[720,1280],"color":"BT.709","black_or_freeze":False,"visual_qa":"pending human visual review","publication":False,"audio":False}
(p.parent/"recibo.json").write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+"\n")
