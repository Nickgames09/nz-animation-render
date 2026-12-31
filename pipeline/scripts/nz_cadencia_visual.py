#!/usr/bin/env python3
"""Measure encoded frame timing and perceptual motion cadence in a local NZ proxy.
No publish, audio, interpolation or installation. Static/stop-motion holds are artistic review flags, not proof of missing frames.
"""
import argparse, json, subprocess, tempfile
from fractions import Fraction
from pathlib import Path
import numpy as np

W,H=180,320
def timing(pts,fps,expected):
    values=np.asarray(pts,dtype=float)
    finite=bool(np.isfinite(values).all())
    dt=np.diff(values) if finite else np.array([])
    drift=np.abs(values-values[0]-np.arange(len(values))/fps) if len(values) and finite else None
    worst=float(drift.max()) if drift is not None else None
    target=1/fps
    gaps=np.flatnonzero(dt>1.5*target).tolist()
    irregular=np.flatnonzero(np.abs(dt-target)>0.001).tolist()
    return {"desvio_max_ms":round(worst*1000,4) if worst is not None else None,"timestamps":len(pts),"fps_esperado":fps,"min_intervalo_ms":round(float(dt.min())*1000,4) if len(dt) else None,"max_intervalo_ms":round(float(dt.max())*1000,4) if len(dt) else None,"gaps":gaps,"irregulares":irregular,"cfr":worst is not None and worst<=.0011 and len(pts)==expected and len(dt)==expected-1 and not irregular}

def motion_summary(mad,moved,fps):
    mad=np.asarray(mad,dtype=float);moved=np.asarray(moved,dtype=float)
    # Scale screen-change threshold with native frame interval, not with output FPS label.
    scale=30/fps
    near=(mad<=0.20*scale)&(moved<=0.005*scale)
    runs=[];start=None
    for i,flag in enumerate(near):
        if flag and start is None:start=i
        if not flag and start is not None:runs.append((start,i));start=None
    if start is not None:runs.append((start,len(near)))
    holds=[{"inicio_s":round(a/fps,3),"duracao_s":round((b-a)/fps,3)} for a,b in runs if (b-a)/fps>=0.25]
    isolated=int(np.sum(near[1:-1]&~near[:-2]&~near[2:])) if len(near)>2 else 0
    pct=100*float(near.mean()) if len(near) else 0
    longest=max([(b-a)/fps for a,b in runs] or [0])
    warnings=[]
    if pct>=15:warnings.append("muitas_transicoes_quase_paradas")
    if longest>=0.5:warnings.append("hold_longo_revisar_arte")
    if isolated/max(len(near),1)>=0.20:warnings.append("alternancia_de_possivel_pose_repetida")
    return {"intervalos_analisados":len(near),"quadros_amostrados_identicos":int((mad==0).sum()),"pares_quase_parados":int(near.sum()),"quase_parados_pct":round(pct,1),"isolados":isolated,"maior_hold_s":round(longest,3),"holds":holds,"diferenca_mediana":round(float(np.median(mad)),3) if len(mad) else None,"avisos":warnings}

def analyze(path,fps,expected):
    raw=subprocess.check_output(["ffprobe","-v","error","-select_streams","v:0","-show_entries","stream=avg_frame_rate,nb_frames,width,height,codec_name:frame=best_effort_timestamp_time:format=duration,size","-show_frames","-of","json",str(path)])
    d=json.loads(raw)
    if not d.get("streams"):
        raise ValueError("Sem faixa de vídeo")
    s=d["streams"][0]
    pts=[float(f["best_effort_timestamp_time"]) for f in d["frames"] if "best_effort_timestamp_time" in f]
    time=timing(pts,fps,expected)
    if len(pts)!=len(d["frames"]):
        raise ValueError("Quadro sem timestamp")
    previous=None;mad=[];moved=[];n=0
    with tempfile.TemporaryFile() as err:
        proc=subprocess.Popen(["ffmpeg","-v","error","-xerror","-nostdin","-i",str(path),"-map","0:v:0","-vf",f"scale={W}:{H}:flags=area,format=gray","-fps_mode","passthrough","-f","rawvideo","-"],stdout=subprocess.PIPE,stderr=err)
        try:
            while True:
                b=proc.stdout.read(W*H)
                if not b:break
                if len(b)!=W*H:raise ValueError("quadro incompleto")
                a=np.frombuffer(b,dtype=np.uint8).astype(np.int16)
                if previous is not None:
                    diff=np.abs(a-previous);mad.append(float(diff.mean()));moved.append(float((diff>5).mean()))
                previous=a;n+=1
            if proc.wait():raise ValueError("decodificacao falhou")
        finally:
            if proc.poll() is None:proc.kill();proc.wait()
    if not time["cfr"] or n!=expected or Fraction(s["avg_frame_rate"])!=fps:
        status="REVISAR_CADENCIA_ENCODED"
    else:status="PTS_CFR_OK"
    return {"schema":1,"arquivo":path.name,"quadros_previstos":expected,"quadros_decodificados":n,"fps_nominal":s["avg_frame_rate"],"resolucao":[s["width"],s["height"]],"bitrate_kbps":round(int(d["format"]["size"])*8/float(d["format"]["duration"])/1000),"tempo":time,"movimento":motion_summary(mad,moved,fps),"status":status,"arte":"PENDENTE","publicacao":False,"nota":"PTS constantes nao garantem fluidez. Quase parados podem ser pausas intencionais; avaliar ritmo/poses e playback no aparelho."}

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("video",type=Path);p.add_argument("--fps",type=int,choices=(30,60),required=True);p.add_argument("--quadros",type=int,required=True);args=p.parse_args()
    if args.quadros<2:p.error("total esperado >=2")
    try:r=analyze(args.video.resolve(strict=True),args.fps,args.quadros);print(json.dumps(r,ensure_ascii=False,indent=2,allow_nan=False));return 0 if r["status"]=="PTS_CFR_OK" else 2
    except (OSError,ValueError,KeyError,TypeError,ZeroDivisionError,subprocess.SubprocessError) as e:
        print(json.dumps({"status":"REVISAR","erro":str(e),"arte":"PENDENTE","publicacao":False},ensure_ascii=False));return 2
if __name__=="__main__":raise SystemExit(main())

