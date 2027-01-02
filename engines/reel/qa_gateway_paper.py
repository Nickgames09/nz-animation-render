"""Validate the actual silent Reel pilot and bind it to the prior intake/prepare."""
import hashlib,json,subprocess,sys
from pathlib import Path
from fractions import Fraction
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/"scripts"))
from nz_geo_gateway import canonical,pilot_inputs
def require(cond,msg):
 if not cond:raise ValueError(msg)
def run(*cmd):return subprocess.check_output(cmd,text=True)
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def main():
 target,prepared,seek,envelope,interval=map(Path,sys.argv[1:]);out=target.parent
 recfile=out/"receipt.json";r=json.loads(recfile.read_text());m=json.loads(prepared.read_text());seeks=json.loads(seek.read_text())
 from preparar_geo_ep import plan
 w=json.loads(envelope.read_text());i=json.loads(interval.read_text())
 expected=plan(w,i)
 require(m==expected and r["estado"]=="pilot_ready" and r["operacao"]=="piloto","Prepare/entrada divergente")
 require(all(r[k]==m[k] for k in ("render_interval","sha256_intervalo_canonico","sha256_peca_canonica","origem_sha256_declarado","segments")),"Intervalo/hashes divergentes")
 n=i["frames"]
 require(r["frames"]==n and r["frames_peca"]==2162 and seeks["frames"]==n and seeks["fps"]==30 and seeks["unique"]==5 and seeks["deterministic"] is True,"Seek real não aprovado")
 info=json.loads(run("ffprobe","-v","error","-show_streams","-show_format","-show_frames","-of","json",str(target)))
 require(len(info["streams"])==1,"O piloto deve ser mudo")
 v=info["streams"][0]
 require(v["codec_type"]=="video" and (v["width"],v["height"])==(720,1280),"Dimensão")
 require(Fraction(v["r_frame_rate"])==30 and Fraction(v["avg_frame_rate"])==30 and int(v["nb_frames"])==n,"Cadência")
 require(all(v.get(k)=="bt709" for k in ("color_space","color_primaries","color_transfer")),"Cor")
 pts=[float(f["best_effort_timestamp_time"]) for f in info["frames"] if f["media_type"]=="video"]
 require(len(pts)==n and max(abs(t-j/30) for j,t in enumerate(pts))<=1e-5,"PTS")
 require(abs(float(info["format"]["duration"])-n/30)<.002,"Duração")
 md5=[line.split(",")[-1].strip() for line in run("ffmpeg","-v","error","-i",str(target),"-map","0:v:0","-f","framemd5","-").splitlines() if not line.startswith("#")]
 require(len(md5)==n and len(set(md5))==n,"Quadros decodificados repetidos")
 motion=subprocess.run(["ffmpeg","-hide_banner","-nostats","-i",str(target),"-vf","blackdetect=d=0.15:pix_th=0.1,freezedetect=n=-60dB:d=0.65","-an","-f","null","-"],capture_output=True,text=True,check=True).stderr
 (out/"motion.log").write_text(motion)
 require("black_start:" not in motion and "freeze_start:" not in motion,"Alerta de tela preta/congelamento")
 # Renderer pin checks each i/30 capture. Simulated state tests prove step:30,
 # while real out-of-order canvas seeks and decoded hashes corroborate the output.
 log=(out/"render-paper.log").read_text()
 require(f"{n}/{n} frames" in log,"Contagem final de capturas nativas ausente")
 r.update(estado="pilot_rendered",qa_tecnico="PASS",qa_artistico="PENDENTE",publicacao=False,
          audio="mudo_aguarda_voz_privada",render_sha256=sha(target),prepare_receipt_sha256=sha(prepared),
          decoded_unique_frames=len(set(md5)),native_captured_frames=n,max_pts_error=max(abs(t-j/30) for j,t in enumerate(pts)),
          size=[720,1280],duration=n/30,color="BT.709",black_or_freeze=False,seek_deterministic=seeks)
 recfile.write_bytes(canonical(r))
if __name__=="__main__":main()
