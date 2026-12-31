"""Constrói a cena de referência de 17 s com os recursos locais do projeto NZ."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parent
PIPE = ROOT.parents[1] / "pipeline" / "scripts"
FF = ["ffmpeg","-nostdin","-v","error","-n","-xerror"]
CUTS = [0,63,123,179,215,243,297,330,382,418,510]
PALETTE = {"camisa","jaqueta","cabelo","faixa","detalhe","plataformas","legenda"}

def run(*args, cwd=None, **kw):
    subprocess.run([str(a) for a in args],check=True,cwd=cwd,**kw)

def check():
    missing = [name for name in ["ffmpeg","ffprobe","g++","fc-match"] if not shutil.which(name)]
    if missing:
        raise SystemExit("Faltam ferramentas: "+", ".join(missing))
    if sys.version_info < (3,10):
        raise SystemExit("Requer Python 3.10+")
    import numpy
    font = subprocess.check_output(["fc-match","-f","%{family}","Open Sans Extrabold"],text=True)
    if "Open Sans" not in font:
        raise SystemExit("Falta Open Sans Extrabold. A fonte afeta as quebras de linha.")
    for item in [PIPE/"nz_acabamento.py",PIPE/"loudness.py",ROOT/"audio/bed.flac",ROOT/"audio/cues.flac"]:
        if not item.is_file():
            raise SystemExit(f"Arquivo ausente: {item.name}")
    if "libx264" not in subprocess.check_output(["ffmpeg","-hide_banner","-encoders"],text=True):
        raise SystemExit("Falta o encoder libx264")
    print(f"Python {sys.version.split()[0]} | numpy {numpy.__version__} | {font}",flush=True)

def stamp(n):
    ms = round(n*1000/30)
    return f"00:00:{ms//1000:02},{ms%1000:03}"

def config(src, temp):
    data=json.loads(src.read_text(encoding="utf8"))
    caps=data["legendas"]
    if len(caps)!=9 or any(not isinstance(pair,list) or len(pair)!=2 for pair in caps):
        raise ValueError("Este storyboard requer nove pares de linhas")
    def word(line,limit=16,empty=False):
        if (not isinstance(line,str) or not line.isprintable() or len(line.upper())>limit
                or (not empty and not line.strip())):
            raise ValueError("Texto inválido ou longo para o enquadramento")
        return json.dumps(line.upper(),ensure_ascii=False)
    colors=data["cores"]
    if set(colors)!=PALETTE or not all(re.fullmatch("#[0-9a-fA-F]{6}",v) for v in colors.values()):
        raise ValueError("Revise as sete cores hexadecimais")
    lines=[f"constexpr int COR_{k.upper()}=0x{v[1:]};" for k,v in colors.items()]
    for i,name in enumerate(("FIRST","LAST")):
        values=", ".join(word(pair[i],16,not i) for pair in caps)
        lines.append("constexpr const char* "+name+"[]={"+values+"};")
    a,b=data["escolhas"]
    question,call=data["pergunta"],data["chamada"]
    for name,val,n in [("OPTION_A",a,10),("OPTION_B",b,10),("QUESTION",question,14),("CALL_TO_ACTION",call,21)]:
        lines.append(f"constexpr const char* {name}={word(val,n)};")
    (temp/"episode.h").write_text("\n".join(lines)+"\n",encoding="utf8")
    text=["\n".join(filter(None,pair)) for pair in caps]
    text.append(f"{question} {call}\nA — {a}   •   B — {b}")
    return "\n\n".join(f"{i+1}\n{stamp(CUTS[i])} --> {stamp(CUTS[i+1])}\n{x}" for i,x in enumerate(text))+"\n"

def compile_scene(temp, proof=False):
    exe=temp/"scene"
    run("g++","-O3","-std=c++17","-ffast-math","-march=native","-DUI","-I",temp,
        *(["-DOBBY_PROOF"] if proof else []),ROOT/"src/film.cpp","-l:libcairo.so.2","-o",exe)
    return exe

def render(exe,temp,jobs):
    def batch(j):
        stamps=[f"{n/30:.8f}" for n in range(j*85,(j+1)*85)]
        out=temp/f"scene-{j}.mp4"
        with subprocess.Popen([str(exe),"2160",*stamps],stdout=subprocess.PIPE) as proc:
            try:
                run(*FF,"-f","rawvideo","-pix_fmt","bgra","-s","2160x3840","-framerate",30,"-i","-",
                    "-filter_threads",1,"-vf","scale=1080:1920:flags=lanczos:out_color_matrix=bt709,format=yuv420p",
                    "-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709","-c:v","libx264","-crf",15,
                    "-preset","veryfast","-threads",2,"-movflags","+faststart",out,stdin=proc.stdout)
            finally:
                proc.stdout.close()
            if proc.wait():
                raise RuntimeError("Falha na captura 3D")
        frames=subprocess.check_output(["ffprobe","-v","error","-select_streams","v:0","-show_entries",
                                        "stream=nb_frames","-of","csv=p=0",str(out)],text=True)
        if frames.strip()!="85":
            raise RuntimeError(f"Lote incompleto {j}")
        print(f"Lote {j+1}/6 pronto",flush=True)
    with ThreadPoolExecutor(max_workers=jobs) as pool:
        list(pool.map(batch,range(6)))
    (temp/"list.txt").write_text("".join(f"file 'scene-{i}.mp4'\n" for i in range(6)))
    run(*FF,"-f","concat","-safe",1,"-i","list.txt","-c","copy","frames.mp4",cwd=temp)
    # Preserva a nitidez com as mesmas configurações de distribuição da prova.
    run(*FF,"-i","frames.mp4","-c:v","libx264","-threads",7,"-preset","fast","-crf",19.5,
        "-pix_fmt","yuv420p","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709",
        "track.mp4",cwd=temp)

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("modo",choices=["check","preview","final"])
    ap.add_argument("--episodio",type=Path,default=ROOT/"episodio.json")
    ap.add_argument("--saida",type=Path,default=Path("nz-obby-saida"))
    ap.add_argument("--voz",type=Path,help="Narração original autorizada já alinhada a partir de 0 s")
    ap.add_argument("--jobs",type=int,choices=range(1,7),default=2)
    args=ap.parse_args()
    check()
    out=args.saida.resolve()
    if out.exists() and args.modo!="check":
        raise SystemExit("A pasta de saída já existe. Escolha outra com --saida")
    if args.voz and (not args.voz.is_file() or args.modo!="final"):
        raise SystemExit("Use --voz com arquivo existente e modo final")
    with tempfile.TemporaryDirectory(prefix="nz-obby-") as td:
        tmp=Path(td)
        srt=config(args.episodio,tmp)
        exe=compile_scene(tmp)
        for name in ("bed","cues"):
            run(*FF,"-i",ROOT/f"audio/{name}.flac","-c:a","pcm_s16le",tmp/f"{name}.wav")
        run(sys.executable,ROOT/"mix.py",cwd=tmp)
        if args.modo=="check":
            run(exe,"180","0.15","10.4","16.92",stdout=subprocess.DEVNULL)
            print("Compilação, três quadros e mix conferidos")
            return
        out.mkdir(parents=True,exist_ok=False)
        (out/"NZ-Nick-Obby.srt").write_text(srt,encoding="utf8")
        if args.modo=="preview":
            frames=["0.3","2.7","4.95","6.4","7.67","9.2","10.42","11.85","13.4","16.68"]
            with (tmp/"prova.bgra").open("wb") as f:
                run(exe,540,*frames,stdout=f)
            run(*FF,"-f","rawvideo","-pix_fmt","bgra","-s","540x960","-i",tmp/"prova.bgra",
                "-vf","scale=324:576,tile=5x2:padding=3","-frames:v",1,"-q:v",2,out/"prova.jpg")
            return
        render(exe,tmp,args.jobs)
        voice=["--voz",args.voz.resolve()] if args.voz else []
        run(sys.executable,PIPE/"nz_acabamento.py",tmp/"track.mp4","--estilo","nz-obby","--perfil","3d",
            "--mix",tmp/"mix.wav","--saida",out/"entrega",*voice)

if __name__=="__main__":
    main()
