"""Gate actual encoded clip: native poses, 60fps, physical contact, pixels and timing."""
import hashlib,json,math,re,statistics,subprocess,sys
from fractions import Fraction
from pathlib import Path
out=Path(sys.argv[1]);mp=out/"nz-stickman-regador-v2.mp4";r=json.loads((out/"prepare.json").read_text());q=json.loads((out/"seek.json").read_text())
def require(ok,why):
 if not ok:raise ValueError(why)
def run(*a):return subprocess.check_output(a,text=True)
require(r["frames"]==540 and r["fps"]==60 and abs(r["duration"]-r["frames"]/r["fps"])<1e-9,"Prepared duration grid mismatch")
require(q["poses"]==540 and q["fps"]==60 and q["unique_seeks"]==8 and q["deterministic"] is True and q["exact_rounds"]==2 and q["warmup_frames"]==16,"Native seek gate")
require(q["max_foot_drift"]<=1e-8 and q["planted_pairs"]>=735 and q["min_idle_knee"]>=145 and q["min_support_knee"]>=125 and q["min_swing_knee"]>=95 and q["max_com_to_support"]<.40 and q["max_hip_step"]<.025 and q["max_hand_gap"]<=1e-8 and q["drop_pose_count"]>=180 and q["impact_pose_count"]>=50 and q["max_water_hit_error"]<.22 and q["camera_matrix_error"]==0 and q["dual_grip_frames"]>=95 and q["max_second_hand_gap"]<=1e-8 and q["window_min_drops"]>=7 and q["window_shoulder_travel"]>.13 and q["window_tilt_delta"]>.20,"Stickman fixed-camera physical gate plus pour window")
p=json.loads(run("ffprobe","-v","error","-show_streams","-show_format","-show_frames","-of","json",str(mp)));require(len(p["streams"])==1,"Video only")
v=p["streams"][0];require(v["codec_type"]=="video" and (v["width"],v["height"])==(720,1280),"Size")
require(Fraction(v["avg_frame_rate"])==60 and Fraction(v["r_frame_rate"])==60 and int(v["nb_frames"])==540,"CFR")
require(all(v.get(k)=="bt709" for k in ("color_space","color_transfer","color_primaries")),"BT709")
pts=[float(f["best_effort_timestamp_time"]) for f in p["frames"] if f["media_type"]=="video"];e=max(abs(t-i/60) for i,t in enumerate(pts));duration_measured=float(p["format"]["duration"]);duration_expected=r["frames"]/r["fps"]
require(len(pts)==540 and e<=1e-5 and abs(duration_measured-duration_expected)<.002,"PTS/duration")
md5=[line.split(",")[-1].strip() for line in run("ffmpeg","-v","error","-i",str(mp),"-map","0:v:0","-f","framemd5","-").splitlines() if not line.startswith("#")];require(len(md5)==540 and len(set(md5))==540,"Decoded duplicates")
motion=subprocess.run(["ffmpeg","-hide_banner","-nostats","-i",str(mp),"-vf","blackdetect=d=0.15:pix_th=0.1,freezedetect=n=-60dB:d=0.65","-an","-f","null","-"],capture_output=True,text=True,check=True).stderr
(out/"motion.log").write_text(motion);require("black_start:" not in motion and "freeze_start:" not in motion,"Black/freeze")
native=re.search(r"540/540 frames\s+(\d+)s",(out/"render.log").read_text());require(native,"Capture count missing")
raw=subprocess.check_output(["ffmpeg","-v","error","-i",str(mp),"-vf","scale=180:320:flags=area,format=gray","-f","rawvideo","-"]);size=180*320;require(len(raw)==size*540,"Motion sample")
def metric(step):
 d=[]
 for i in range(step,540,step):
  a=raw[(i-step)*size:i*size-(step-1)*size];b=raw[i*size:(i+1)*size]
  d.append(sum(abs(x-y) for x,y in zip(a,b))/size)
 tail=d[-(60//step):]
 win=[x for j,x in enumerate(d) if 305<=(j+1)*step<=350]
 return {"pairs":len(d),"median_luma_delta":statistics.median(d),"near_fraction_lt_0_25":sum(x<.25 for x in d)/len(d),"tail_1s_median":statistics.median(tail),"tail_1s_near_fraction":sum(x<.25 for x in tail)/len(tail),"pour_window_median":statistics.median(win),"pour_window_near_fraction":sum(x<.25 for x in win)/len(win)}
adjacent=metric(1);matched=metric(2)
require(matched["median_luma_delta"]>=.25 and matched["near_fraction_lt_0_25"]<=.70 and matched["tail_1s_median"]>=.30 and matched["tail_1s_near_fraction"]<=.70 and matched["pour_window_median"]>=.25 and matched["pour_window_near_fraction"]<=.70,"Perceptual motion gate including final second and pour window")
receipt={**r,**q,"duration":duration_measured,"duration_expected":duration_expected,"estado":"rendered_review","qa_tecnico":"PASS","qa_artistico":"PENDENTE","publicacao":False,"render_sha256":hashlib.sha256(mp.read_bytes()).hexdigest(),"native_frames":540,"decoded_unique":540,"max_pts_error":e,"size":[720,1280],"color":"BT.709","render_seconds":int(native.group(1)),"black_or_freeze":False,"motion_adjacent_60":adjacent,"motion_matched_30":matched}
(out/"receipt.json").write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+"\n")
