# QA tecnico + checklist visual. REPROVADO/PENDENTE bloqueia merge/publicacao.
import subprocess, json, sys, pathlib
def probe(p):
    r=subprocess.run(["ffprobe","-v","quiet","-print_format","json","-show_streams","-show_format",p],capture_output=True,text=True)
    return json.loads(r.stdout) if r.returncode==0 else {}
rows=[]
for route in ["psd2live","skelform","randabones"]:
    mp4=f"out/{route}.mp4"; info=probe(mp4) if pathlib.Path(mp4).exists() else {}
    v=[s for s in info.get("streams",[]) if s.get("codec_type")=="video"]
    ok=bool(v and v[0].get("width")==1080 and v[0].get("height")==1920)
    rows.append({"route":route,"exists":pathlib.Path(mp4).exists(),"spec_ok":ok,
                 "duration":info.get("format",{}).get("duration"),"verdict":"PENDENTE_VISUAL" if ok else "PENDENTE_SEM_RENDER"})
    if ok:
        subprocess.run(["ffmpeg","-y","-i",mp4,"-vf","fps=1,scale=270:480,tile=5x2",f"out/{route}-contact.png"],check=False)
pathlib.Path("out/qa-ab.json").write_text(json.dumps(rows,indent=2))
print(json.dumps(rows,indent=2))
print("CHECKLIST VISUAL (humano/QA agente): articulação sem descolar; blink; boca Rhubarb; grip/contato; slime chão+sombra; HUD/legenda zona segura; figurantes dessaturados; sem barra topo.")
