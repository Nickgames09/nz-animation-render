"""Validate the actual silent Reel pilot and bind it to the prior intake/prepare."""
import hashlib,json,subprocess,sys
from pathlib import Path
from fractions import Fraction
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/"scripts"))
from nz_geo_gateway import canonical
import statistics
def require(cond,msg):
 if not cond:raise ValueError(msg)
def run(*cmd):return subprocess.check_output(cmd,text=True)
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def main():
 target,prepared,revision,seek,envelope,interval=map(Path,sys.argv[1:]);out=target.parent
 recfile=out/"receipt.json";r=json.loads(recfile.read_text());m=json.loads(prepared.read_text());seeks=json.loads(seek.read_text());rev=json.loads(revision.read_text())
 from preparar_geo_ep import plan
 w=json.loads(envelope.read_text());i=json.loads(interval.read_text())
 expected=plan(w,i)
 require(m==expected and r["estado"]=="revision_ready_60" and r["operacao"]=="piloto-revisao-60","Prepare/entrada divergente")
 require(all(r[k]==m[k] for k in ("render_interval","sha256_intervalo_canonico","sha256_peca_canonica","origem_sha256_declarado","segments")),"Intervalo/hashes divergentes")
 n=i["frames"]*2
 require(r["source_frames"]==194 and r["source_fps"]==30 and r["frames"]==n and r["frames_peca"]==2162 and r["fps"]==60,"Grade de revisão")
 require(rev["source_interval_receipt_sha256"]==sha(prepared) and rev["output_frames"]==n and rev["output_fps"]==60 and rev["source_frames"]==194 and rev["source_fps"]==30 and all(rev[k]==r[k] for k in ("sha256_peca_canonica","origem_sha256_declarado","sha256_intervalo_canonico")),"Recibo de revisão divergente")
 require(seeks["frames"]==n and seeks["fps"]==60 and seeks["unique"]==8 and seeks["deterministic"] is True and seeks["source_step"]==60,"Seek real não aprovado")
 info=json.loads(run("ffprobe","-v","error","-show_streams","-show_format","-show_frames","-of","json",str(target)))
 require(len(info["streams"])==1,"O piloto deve ser mudo")
 v=info["streams"][0]
 require(v["codec_type"]=="video" and (v["width"],v["height"])==(720,1280),"Dimensão")
 require(Fraction(v["r_frame_rate"])==60 and Fraction(v["avg_frame_rate"])==60 and int(v["nb_frames"])==n,"Cadência")
 require(all(v.get(k)=="bt709" for k in ("color_space","color_primaries","color_transfer")),"Cor")
 pts=[float(f["best_effort_timestamp_time"]) for f in info["frames"] if f["media_type"]=="video"]
 require(len(pts)==n and max(abs(t-j/60) for j,t in enumerate(pts))<=1e-5,"PTS")
 require(abs(float(info["format"]["duration"])-n/60)<.002,"Duração")
 md5=[line.split(",")[-1].strip() for line in run("ffmpeg","-v","error","-i",str(target),"-map","0:v:0","-f","framemd5","-").splitlines() if not line.startswith("#")]
 require(len(md5)==n and len(set(md5))==n,"Quadros decodificados repetidos")
 motion=subprocess.run(["ffmpeg","-hide_banner","-nostats","-i",str(target),"-vf","blackdetect=d=0.15:pix_th=0.1,freezedetect=n=-60dB:d=0.65","-an","-f","null","-"],capture_output=True,text=True,check=True).stderr
 (out/"motion.log").write_text(motion)
 require("black_start:" not in motion and "freeze_start:" not in motion,"Alerta de tela preta/congelamento")
 # Renderer pin checks each i/60 capture. Simulated state tests prove step:60,
 # while real out-of-order canvas seeks and decoded hashes corroborate the output.
 log=(out/"render-paper.log").read_text()
 require(f"{n}/{n} frames" in log,"Contagem final de capturas nativas ausente")
 # Compare equivalent time deltas at 30 Hz, as well as adjacent 60 Hz.
 raw=subprocess.check_output(["ffmpeg","-v","error","-i",str(target),"-vf","scale=180:320:flags=area,format=gray","-f","rawvideo","-"])
 size=180*320;require(len(raw)==n*size,"Amostras de movimento divergentes")
 def metric(step):
  chosen=range(0,n,step);d=[]
  for a,b in zip(chosen,range(step,n,step)):
   p=raw[a*size:(a+1)*size];q=raw[b*size:(b+1)*size]
   d.append(sum(abs(x-y) for x,y in zip(p,q))/size)
  return {"pairs":len(d),"median_abs_y":statistics.median(d),"near_lt_0_25":sum(x<.25 for x in d),"near_fraction":sum(x<.25 for x in d)/len(d)}
 adjacent=metric(1);matched=metric(2)
 baseline={"artifact":18340021858,"mp4_sha256":"fa804290204db654e21723f1c351e95fc1e8df128b2c240f9687f5de3c7c5694","pairs":193,"median_abs_y":0.139375,"near_lt_0_25":181,"near_fraction":181/193}
 report={"metric":"mean absolute luma delta, 180x320 area downscale, 0–255; neither artistic QA nor motion-vector speed","baseline_30":baseline,"revision_60_adjacent":adjacent,"revision_60_matched_30":matched,"motion_gate":matched["median_abs_y"]>=baseline["median_abs_y"]*1.2 and matched["near_fraction"]<=.90}
 (out/"motion-ab.json").write_bytes(canonical(report))
 require(report["motion_gate"],"Movimento comparável não melhorou suficientemente")
 r.update(estado="pilot_revision_rendered",motion_ab=report,revision_receipt_sha256=sha(revision),qa_tecnico="PASS",qa_artistico="PENDENTE",publicacao=False,
          audio="mudo_aguarda_voz_privada",render_sha256=sha(target),prepare_receipt_sha256=sha(prepared),
          decoded_unique_frames=len(set(md5)),native_captured_frames=n,max_pts_error=max(abs(t-j/60) for j,t in enumerate(pts)),
          size=[720,1280],duration=n/60,color="BT.709",black_or_freeze=False,seek_deterministic=seeks)
 recfile.write_bytes(canonical(r))
if __name__=="__main__":main()
