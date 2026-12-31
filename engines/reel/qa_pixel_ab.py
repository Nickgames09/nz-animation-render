"""Comparação offline de cadência nativa. Não renderiza, não baixa nem interpola.
Uso: python qa_pixel_ab.py baseline30.mp4 candidato60.mp4
A luma MAD é proxy de mudança visual; não equivale a percepção subjetiva.
"""
import argparse
import json
import subprocess
from pathlib import Path
import numpy as np

def call(args):
    return subprocess.check_output(args)

def sample(path, expected):
    f=json.loads(call(["ffprobe","-v","error","-show_streams","-select_streams","v:0","-show_entries","stream=width,height,avg_frame_rate,nb_frames,duration:frame=best_effort_timestamp_time","-show_frames","-of","json",str(path)]))
    s=f["streams"][0]
    pts=np.array([float(x["best_effort_timestamp_time"]) for x in f["frames"]])
    fps,frames=expected
    assert (s["width"],s["height"])==(720,1280)
    assert s["avg_frame_rate"]==f"{fps}/1"
    assert len(pts)==frames and int(s["nb_frames"])==frames
    gaps=int(np.sum(np.abs(np.diff(pts)-1/fps)>1.1e-6))
    assert gaps==0
    raw=call(["ffmpeg","-v","error","-i",str(path),"-vf","scale=180:320,format=gray","-f","rawvideo","pipe:1"])
    luma=np.frombuffer(raw,dtype=np.uint8).reshape(-1,320,180)
    assert len(luma)==frames
    hm=call(["ffmpeg","-v","error","-i",str(path),"-f","framemd5","pipe:1"]).decode()
    hashes=[l.split(",")[-1].strip() for l in hm.splitlines() if l and not l.startswith("#")]
    assert len(hashes)==frames
    return luma,{"fps":fps,"frames":frames,"pts_gaps":gaps,"pts_last":float(pts[-1]),"decoded":len(luma),"hashes_distintos":len(set(hashes)),"pares_hash_iguais":sum(a==b for a,b in zip(hashes,hashes[1:])),"bytes":path.stat().st_size}

def metrics(a):
    d=np.abs(a[1:].astype(np.int16)-a[:-1].astype(np.int16))
    mad=d.mean(axis=(1,2));chg=(d>5).mean(axis=(1,2))
    near=(mad<=.2)&(chg<=.005)
    isolated=int(np.sum(near&np.r_[True,~near[:-1]]&np.r_[~near[1:],True]))
    runs=[];start=None
    for i,b in enumerate(np.r_[near,False]):
        if b and start is None:start=i
        if not b and start is not None:runs.append(i-start);start=None
    return {"pares":len(near),"near_still":int(near.sum()),"near_pct":round(float(near.mean()*100),4),"isolados":isolated,"maior_corrida":max(runs,default=0),
            "near_paridade":[int(near[::2].sum()),int(near[1::2].sum())],"mad_media":float(mad.mean()),"mad_p50":float(np.percentile(mad,50)),"mad_p95":float(np.percentile(mad,95)),"mad_p99":float(np.percentile(mad,99))}

def main():
    p=argparse.ArgumentParser();p.add_argument("baseline",type=Path);p.add_argument("candidato",type=Path);a=p.parse_args()
    base,am=sample(a.baseline,(30,330));v60,bm=sample(a.candidato,(60,660))
    paired=v60[::2];assert len(paired)==len(base)
    same=np.abs(paired.astype(np.int16)-base.astype(np.int16)).mean(axis=(1,2))
    print(json.dumps({"baseline30":am|metrics(base),"candidato60":bm|metrics(v60),"candidato60_amostra_30fps":metrics(paired),
        "mad_entre_versoes_mesmos_instantes":{"media":float(same.mean()),"p95":float(np.percentile(same,95))},
        "limites":"Compare amostra 30fps para horizonte temporal igual; near-still raw 60 pode crescer por deslocamentos menores. Luma não mede percepção subjetiva; revisar quadros/contato."},ensure_ascii=False,indent=2))
if __name__=="__main__":main()
