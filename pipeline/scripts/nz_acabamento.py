"""Acabamento e revisão local da NZ. Nenhum comando de publicação ou instalação."""
import argparse, json, re, subprocess, sys, tempfile
from fractions import Fraction
from pathlib import Path

import numpy as np
from loudness import medir

FF = ["ffmpeg", "-v", "error", "-nostdin", "-xerror", "-n"]
PERFIS = {
    "recorte": ("lanczos", "Vínculo ombro, cotovelo, mão e objeto. Conferir oclusão dos dedos e apoio dos pés."),
    "pixel": ("neighbor", "Bordas e escala inteira. Conferir jitter, ciclos de passos e leitura da silhueta."),
    "3d": ("lanczos", "Checar contato, reflexos, enquadramento, interseções, peso e reação ao impacto."),
    "massinha": ("lanczos", "Preservar cadência das poses e marcas do material. Checar continuidade de volume e iluminação."),
    "papel": ("lanczos", "Conferir recorte, sombras entre planos, pivôs e parallax com bordas cobertas."),
    "ilustracao": ("lanczos", "Preservar textura, contraste e traço. Validar gesto, profundidade, luz e transição."),
    "ciencia": ("lanczos", "Validar espécie, anatomia, escala, causa e efeito com fonte. Dar tempo para ler detalhes."),
    "dados": ("lanczos", "Checar escalas, fonte, números e rótulos. Animar a relação que explica o dado."),
    "geral": ("lanczos", "Conferir a linguagem do motor original, sujeito em ação e leitura de cada plano."),
}
CHECKS = [
    "Originalidade, tema novo e direitos dos materiais confirmados.",
    "Gancho legível no primeiro segundo e mudança visível a cada ideia.",
    "Pelo menos quatro cenas, normalmente seis ou mais. Revisar a câmera e a profundidade.",
    "Personagens e objetos coerentes em cada quadro. Conferir detalhes ampliados nos contatos.",
    "Legenda em português, destaque amarelo e interface sem cobrir rostos, ação ou controles do celular.",
    "Ouvir voz quando prevista, trilha, efeitos, cortes e fim no proxy de celular.",
    "Veredito da Geo e aprovação do Nicolas para este vídeo específico."
]

def run(*args, cwd=None):
    subprocess.run([str(a) for a in args], check=True, cwd=cwd)

def probe(path):
    raw = subprocess.check_output(["ffprobe","-v","error","-show_streams","-show_format","-of","json",str(path)])
    info = json.loads(raw)
    v = next((s for s in info["streams"] if s["codec_type"] == "video"), None)
    a = next((s for s in info["streams"] if s["codec_type"] == "audio"), None)
    return v, a, float(info["format"]["duration"])

def parse_srt(path, duration):
    cues = []
    def ms(stamp):
        if not re.fullmatch(r"\d\d:[0-5]\d:[0-5]\d,\d{3}", stamp):
            raise ValueError("Tempo SRT inválido")
        h,m,s,f = map(int, re.split("[:,]",stamp))
        return ((h*60+m)*60+s)*1000+f
    for block in re.split(r"\n\s*\n",path.read_text(encoding="utf-8-sig").strip()):
        num, times, *lines = block.splitlines()
        start, end = map(ms, times.strip().split(" --> "))
        if not (num.strip().isdigit() and (cues[-1][1] if cues else 0) <= start < end <= duration*1000+34):
            raise ValueError("SRT fora da duração ou sobreposto")
        if not 1 <= len(lines) <= 2 or any(len(line)>27 or set(line)&set("{}\\<>") for line in lines):
            raise ValueError("Usar até duas linhas curtas de texto simples por legenda")
        cues.append((start,end,lines))
    return cues

def ass(srt, duration, out):
    # Uma linha destaca a palavra final. Duas linhas destacam a segunda.
    header = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: NZ,Open Sans Extrabold,99,&H00FFFFFF,&H0000DDFF,&H00241212,&H660F0819,-1,0,0,0,100,100,0,0,1,8,4,2,78,78,394,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    def clock(ms):
        cs=round(ms/10)
        return f"{cs//360000}:{cs//6000%60:02}:{cs//100%60:02}.{cs%100:02}"
    events=[]
    for a,b,lines in parse_srt(srt,duration):
        lines=[s.upper() for s in lines]
        mark=r"{\1c&H22DCFF&}"
        if len(lines)==2:
            text=lines[0]+r"\N"+mark+lines[1]
        else:
            prefix,sep,last=lines[0].rpartition(" ")
            text=prefix+sep+mark+last
        width=max(sum(1.12 if x in "MWÔÕÃÁÓ" else .68 if x in " IL!.,:" else .91 for x in s) for s in lines)
        size=min(100,int(860/max(1,width)))
        if size < 54:
            raise ValueError(f"Encurte a legenda em {clock(a)} para leitura no celular")
        events.append(f"Dialogue: 0,{clock(a)},{clock(b)},NZ,,0,0,0,,{{\\fs{size}}}{text}\n")
    out.write_text(header+"".join(events),encoding="utf-8")

def finaliza(video, trilha, voz, srt, perfil, pasta, tmp):
    v,a,sec=probe(video)
    if v is None or v["width"]*16!=v["height"]*9:
        raise ValueError("Forneça uma composição vertical 9:16 com enquadramento definido pelo motor")
    if v.get("color_transfer") in {"smpte2084", "arib-std-b67"} or v.get("color_primaries") == "bt2020":
        raise ValueError("Exporte uma cópia SDR do motor com mapeamento de tons antes de finalizar")
    if not trilha and not a:
        raise ValueError("Falta áudio. Use --mix com a trilha e os efeitos sincronizados")
    if perfil=="pixel" and 1080%v["width"] and v["width"]%1080:
        raise ValueError("Pixel art requer escala inteira. Ajuste a resolução no motor")
    audio=trilha or video
    _,sound,d=probe(audio)
    if not sound or abs(float(sound.get("duration",d))-sec)>.12:
        raise ValueError("A duração do mix deve acompanhar a imagem")
    if voz:
        _,track,period=probe(voz)
        if not track or period>sec+.04:
            raise ValueError("Voz ausente ou mais longa que a cena")
        filtro=("[0:a]aresample=48000[bg];[1:a]aresample=48000,apad,asplit=2[vo][sc];"
                "[bg][sc]sidechaincompress=threshold=0.025:ratio=6:attack=15:release=280[soft];"
                "[soft][vo]amix=inputs=2:duration=first:normalize=0[completo]")
        run(*FF,"-i",audio,"-i",voz,"-filter_complex",filtro,"-map","[completo]","-t",sec,"-ac",2,
            "-c:a","pcm_f32le",tmp/"voz.wav")
        audio=tmp/"voz.wav"
    run(sys.executable,Path(__file__).with_name("loudness.py").resolve(),"--audio",audio,"--out-prefix",tmp/"mix")
    # Sem interpolação de quadros. Mantém o ritmo do material original, incluindo stop motion.
    vf=f"scale=1080:1920:flags={PERFIS[perfil][0]}:out_color_matrix=bt709,setsar=1,format=yuv420p,setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709"
    fps=float(Fraction(v["avg_frame_rate"]))
    if 0 < fps < 29.9:
        vf+=",fps=30"
    if srt:
        ass(srt,sec,tmp/"legenda.ass")
        vf+=",ass=legenda.ass"
    encode=["-vf",vf,"-c:v","libx264","-preset","fast","-threads",6,"-crf","18","-colorspace","bt709",
            "-color_trc","bt709","-color_primaries","bt709"]
    if (not srt and fps>=29.9 and v["codec_name"]=="h264" and v["width"]==1080 and v.get("pix_fmt")=="yuv420p"
            and all(v.get(k)=="bt709" for k in ("color_space","color_primaries","color_transfer"))):
        encode=["-c:v","copy"]
    output=pasta/"NZ-final.mp4"
    # Corrigir a partir do WAV, nunca recomprimir o AAC. Medir de novo no MP4.
    gain = 0.18
    for attempt in range(2):
        aac = tmp/f"audio-{attempt}.m4a"
        run(*FF,"-i",tmp/"mix_norm.wav","-af",
            "apad,aresample=192000,alimiter=limit=0.69:attack=4:release=60:level=0:latency=1,"
            f"aresample=48000,volume={gain}dB","-t",sec,"-c:a","aac","-ar",48000,"-b:a","256k",aac)
        result = medir(str(aac))
        error = -14 - result["input_i"]
        headroom = -1.25 - result["input_tp"]
        if not np.isfinite(error) or (abs(error)<=.5 and headroom>=0):
            break
        gain += round(min(headroom, error, 2.0), 2)
    run(*FF,"-i",video,"-i",aac,"-map","0:v:0","-map","1:a:0",*encode,
        "-bsf:v","h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1",
        "-t",sec,"-c:a","copy","-movflags","+faststart",output,cwd=tmp)
    return output


def revisar(video, perfil, estilo, pasta):
    v,a,sec=probe(video)
    if not v:
        raise ValueError("Sem vídeo")
    erros=[]
    def check(ok, msg):
        if not ok:
            erros.append(msg)
    check((v["width"],v["height"])==(1080,1920),"Resolução fora de 1080×1920")
    check(v.get("codec_name")=="h264" and v.get("pix_fmt")=="yuv420p","Codificação fora de H.264 4:2:0")
    check(all(v.get(k)=="bt709" for k in ("color_space","color_primaries","color_transfer")),"Revisar conversão BT.709")
    fps=float(Fraction(v["avg_frame_rate"]))
    check(any(abs(fps-rate)<.09 for rate in [30,60]),"Revisar cadência de entrega 30/60 fps")
    check(bool(a),"Sem áudio")
    lu=peak=None
    if a:
        check(abs(float(a.get("duration",sec))-float(v.get("duration",sec)))<.085,"Durações diferentes")
        med=medir(str(video))
        lu,peak=med["input_i"],med["input_tp"]
        check(abs(lu+14)<=.5,"Volume fora da faixa de −14 LUFS")
        check(peak<=-1,"Pico acima de −1 dBTP")
    # Duas miniaturas em memória. Um quadro uniforme exige inspeção, não diagnóstico automático.
    uniformes=[]; paradas=[]; anterior=None; n=hold=0
    with subprocess.Popen([*FF,"-i",str(video),"-an","-vf","scale=90:160,format=gray","-fps_mode","passthrough",
                           "-f","rawvideo","-"],stdout=subprocess.PIPE) as proc:
        while True:
            chunk=proc.stdout.read(90*160)
            if not chunk:
                break
            if len(chunk)!=90*160:
                raise ValueError("Falha na decodificação")
            frame=np.frombuffer(chunk,dtype=np.uint8).astype(np.int16)
            if frame.std()<2:
                uniformes.append(n)
            if anterior is not None and np.mean(np.abs(anterior-frame))<.12:
                hold+=1
            else:
                if hold>=fps*.75:
                    paradas.append([n-hold-1,n-1])
                hold=0
            n+=1
            anterior=frame
        if proc.wait()!=0:
            raise ValueError("Erro ao decodificar a sequência")
    if hold>=fps*.75:
        paradas.append([n-hold-1,n-1])
    check(n>0 and abs(n-fps*float(v.get("duration",sec)))<=1.1,"Revisar contagem de quadros")
    check(not uniformes,"Revisar quadros uniformes")
    check(not paradas,"Revisar pausas de pelo menos 750 ms")
    run(*FF,"-i",video,"-map","0:v:0","-map","0:a:0?","-vf","scale=720:1280:flags="+PERFIS[perfil][0],
        "-c:v","libx264","-preset","veryfast","-crf",22,"-threads",4,"-c:a","aac","-b:a","160k",
        "-movflags","+faststart",pasta/"celular.mp4")
    run(*FF,"-i",video,"-vf","fps=2,scale=180:320,tile=6x6:padding=2","-q:v",2,pasta/"folha-%03d.jpg")
    data={"estilo":estilo,"perfil":perfil,"quadros":n,"fps":fps,"duracao":sec,
          "LUFS":lu if lu is not None and np.isfinite(lu) else None,
          "pico_dBTP":peak if peak is not None and np.isfinite(peak) else None,
          "uniformes":uniformes,"pausas":paradas,"falhas":erros,
          "tecnica":"REVISAR" if erros else "OK","arte":"PENDENTE","publicacao":False,
          "revisao":[PERFIS[perfil][1]]+CHECKS}
    (pasta/"QA.json").write_text(json.dumps(data,indent=2,ensure_ascii=False,allow_nan=False)+"\n",encoding="utf-8")
    print(f"{estilo} | {n} quadros | {lu} LUFS | {peak} dBTP | técnica {data['tecnica']} | arte PENDENTE")
    if erros:
        print(" / ".join(erros),file=sys.stderr)
    return int(bool(erros))

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("video",type=Path)
    ap.add_argument("--estilo",required=True,help="Nome do estilo no catálogo NZ")
    ap.add_argument("--perfil",choices=PERFIS,required=True)
    ap.add_argument("--saida",type=Path,required=True)
    ap.add_argument("--mix",type=Path,help="Substitui o áudio da entrada por música e efeitos já sincronizados")
    ap.add_argument("--voz",type=Path,help="Voz já alinhada, com redução automática do fundo")
    ap.add_argument("--srt",type=Path,help="Usar somente sobre imagem sem legenda")
    ap.add_argument("--somente-qa",action="store_true")
    args=ap.parse_args()
    if args.somente_qa and (args.mix or args.voz or args.srt):
        ap.error("--somente-qa não altera mídia")
    src=args.video.resolve(strict=True)
    out=args.saida.resolve()
    for p in (args.mix,args.voz,args.srt):
        if p and not p.is_file():
            ap.error(f"Entrada ausente {p}")
    out.mkdir(parents=True,exist_ok=False)
    with tempfile.TemporaryDirectory(dir=out) as folder:
        if not args.somente_qa:
            src=finaliza(src,args.mix.resolve() if args.mix else None,args.voz.resolve() if args.voz else None,
                         args.srt,args.perfil,out,Path(folder))
        return revisar(src,args.perfil,args.estilo,out)
if __name__=="__main__":
    raise SystemExit(main())
