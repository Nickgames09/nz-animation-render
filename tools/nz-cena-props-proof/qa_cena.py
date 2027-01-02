"""Post-encode technical QA; does not encode/render or change catalog approval."""
import hashlib,json,subprocess,sys
from pathlib import Path
from qa_failure import events
p=Path(sys.argv[1]); info=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_frames","-show_streams","-show_format","-of","json",str(p)],text=True))
assert len(info["streams"])==1
v=info["streams"][0]
assert (v["codec_type"],v["width"],v["height"],v["r_frame_rate"],v["avg_frame_rate"],int(v["nb_frames"]))==("video",720,1280,"60/1","60/1",240)
assert v.get('color_range')=='tv' and v.get('pix_fmt')=='yuv420p'
assert all(v.get(k)=="bt709" for k in ("color_primaries","color_transfer","color_space"))
pts=[float(f["best_effort_timestamp_time"]) for f in info["frames"] if f["media_type"]=="video"]
assert len(pts)==240 and max(abs(t-j/60) for j,t in enumerate(pts))<1e-5
assert abs(float(info["format"]["duration"])-4)<.002
md5=[l.split(",")[-1].strip() for l in subprocess.check_output(["ffmpeg","-v","error","-i",str(p),"-f","framemd5","-"],text=True).splitlines() if not l.startswith("#")]
assert len(md5)==240 and len(set(md5))==240
log=subprocess.run(["ffmpeg","-hide_banner","-nostats","-i",str(p),"-vf","blackdetect=d=0.15:pix_th=0.10,freezedetect=n=-50dB:d=0.5","-an","-f","null","-"],capture_output=True,text=True,check=True).stderr
(p.parent/"quality.log").write_text(log)
diagnostic=events(log)
if diagnostic['blocked']:
    diagnostic['status']='BLOCKED_ORIGINAL_FREEZE_BLACK_GATE'
    (p.parent/'failure.json').write_text(json.dumps(diagnostic,indent=2,allow_nan=False)+'\n')
    print(json.dumps(diagnostic,ensure_ascii=False,allow_nan=False),flush=True)
assert "freeze_start:" not in log and "black_start:" not in log
(p.parent/"receipt.json").write_text(json.dumps({"template_git_blob":"b2cc58b0ddff32bf39087e473e6dd9e41be960e4","sha256":hashlib.sha256(p.read_bytes()).hexdigest(),"frames":240,"fps":60,"duration":4,"unique":240,"max_pts_error":max(abs(t-j/60) for j,t in enumerate(pts)),"color":"BT.709","audio":False,"publication":False,"art_approved":False},indent=2)+"\n")
