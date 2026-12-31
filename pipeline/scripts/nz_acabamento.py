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
# Defaults for the existing catalog. Explicit --perfil always wins.
_GRUPOS = {
    "recorte": "stick-figure reel-skills-cartoon-explainer reel-skills-stickman reel-skills-tool-reel-host",
    "papel": "reel-skills-collage-annotated reel-skills-cut-paper reel-skills-ink-zine reel-skills-paper-relief-map reel-skills-retro-collage",
    "pixel": "reel-skills-pixel-16bit reel-skills-pixel-diorama",
    "massinha": "reel-skills-claymation",
    "ciencia": "kurzgesagt zach-3d-films zach-d-films reel-skills-cutaway-xray reel-skills-pixel-science-3d",
    "dados": "graph map-route reel-skills-bar-race reel-skills-data-3d reel-skills-line-graph reel-skills-map-route reel-skills-math-manim reel-skills-probability-physics reel-skills-stat-reveal reel-skills-timeline-rail reel-skills-versus reel-skills-blueprint",
    "ilustracao": "dan-koe minimalistic-graphics reel-skills-boil-line reel-skills-chalkboard reel-skills-single-line-art reel-skills-flat-vector reel-skills-shape-morph reel-skills-sticker-explainer",
    "3d": "reel-skills-landing-replay low-poly minecraft ps2 roblox sims cartoon-3d-short reel-skills-isometric-2-5d reel-skills-lego-brick reel-skills-low-poly-city reel-skills-ps1-lowpoly reel-skills-ps2-y2k reel-skills-roblox-blocky reel-skills-game-story-shorts reel-skills-billboard-2-5d reel-skills-city-night-glow reel-skills-glossy-space reel-skills-process-3d-host reel-skills-hero-object-doc reel-skills-liminal-horror reel-skills-miniature-room reel-skills-product-spin reel-skills-terrain-flyover reel-skills-cartoon-3d",
    "geral": "anthropic breakdown vox reel-skills-kinetic-black reel-skills-vox-editorial reel-skills-bauhaus-beat reel-skills-variety-captions reel-skills-crt-matrix reel-skills-synthwave-vhs reel-skills-case-file-moody reel-skills-audio-viz reel-skills-aurora-glass reel-skills-cyber-hud reel-skills-glitch-cut reel-skills-glow-particles reel-skills-kinetic-quote reel-skills-liquid-motion reel-skills-logo-reveal reel-skills-ui-launch reel-skills-ascii-art reel-skills-code-live-split reel-skills-dot-matrix-art",
}
PERFIL_ESTILO = {key:group for group,keys in _GRUPOS.items() for key in keys.split()}

def perfil_catalogo(estilo):
    if estilo not in PERFIL_ESTILO:
        raise ValueError("Estilo sem perfil automático. Informe --perfil para este motor.")
    return PERFIL_ESTILO[estilo]

CHECKS = [
    "Originalidade, tema novo e direitos dos materiais confirmados.",
    "Gancho legível no primeiro segundo e mudança visível a cada ideia.",
    "Pelo menos seis planos. Revisar a câmera, a profundidade e a atuação.",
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

def parse_srt(path, duration, reflow=False):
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
        if not 1 <= len(lines) <= 2 or any(len(line)>(55 if reflow and len(lines)==1 else 27) or set(line)&set("{}\\<>") for line in lines):
            raise ValueError("Usar até duas linhas curtas de texto simples por legenda")
        cues.append((start,end,lines))
    return cues

def dimensoes(formato, largura=1080):
    if formato not in ("vertical","horizontal"):
        raise ValueError("Formato desconhecido")
    altura=largura*16//9
    return (altura,largura) if formato=="horizontal" else (largura,altura)


def largura_linha(line):
    return sum(1.12 if x in "MWÔÕÃÁÓ" else .68 if x in " IL!.,:" else .91 for x in line)

def equilibrar(lines, disponivel):
    # Preserve explicit breaks and captions already readable in one line.
    if len(lines)!=1 or (len(lines[0])<=27 and largura_linha(lines[0])*56<=disponivel):
        return lines
    words=lines[0].split()
    pairs=[(" ".join(words[:i])," ".join(words[i:])) for i in range(1,len(words))]
    valid=[p for p in pairs if max(map(len,p))<=27]
    if not valid:
        raise ValueError("Encurte a legenda sem quebrar palavras")
    return min(valid,key=lambda p:max(map(largura_linha,p)))

def ass(srt, duration, out, destaques=None, formato="vertical", fps=None):
    w,h=dimensoes(formato)
    margem=108 if formato=="horizontal" else 394
    # A Geo pode fornecer uma palavra explícita por legenda (ordem do SRT).
    # Sem o arquivo, mantém a convenção anterior por compatibilidade.
    header = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {w}
PlayResY: {h}
WrapStyle: 2
ScaledBorderAndShadow: yes
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: NZ,Open Sans Extrabold,99,&H00FFFFFF,&H0000DDFF,&H00241212,&H660F0819,-1,0,0,0,100,100,0,0,1,3,1,2,78,78,{margem},1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    def centis(ms):
        if fps is None:
            return round(ms/10)
        # Millisecond SRT timestamps may be rounded by half a millisecond.
        # Put the ASS boundary after the previous pose and no later than this one.
        frame=max(0,int(np.ceil((ms-.5)*fps/1000)))
        return int(np.floor(frame*100/fps+1e-9))
    def clock(ms):
        cs=centis(ms)
        return f"{cs//360000}:{cs//6000%60:02}:{cs//100%60:02}.{cs%100:02}"
    events=[]
    cues = parse_srt(srt,duration,reflow=True)
    if destaques is not None:
        keywords = json.loads(destaques.read_text(encoding="utf-8-sig"))
        if not isinstance(keywords, list) or len(keywords) != len(cues):
            raise ValueError("Destaques: forneça uma palavra por legenda, na ordem do SRT")
    else:
        keywords = None
    for i,(a,b,lines) in enumerate(cues):
        if centis(b)<=centis(a):
            raise ValueError(f"Legenda {i+1} sem quadro visível")
        lines=equilibrar([s.upper() for s in lines],w-220)
        mark=r"{\1c&H22DCFF&}"
        if keywords is not None:
            word = keywords[i]
            if not isinstance(word,str) or not re.fullmatch(r"\w+(?:[-’']\w+)*",word):
                raise ValueError(f"Destaque inválido na legenda {i+1}")
            pattern = re.compile(r"(?<!\w)" + re.escape(word.upper()) + r"(?!\w)")
            if sum(len(pattern.findall(line)) for line in lines) != 1:
                raise ValueError(f"Destaque ausente ou ambíguo na legenda {i+1}")
            text = r"\N".join(pattern.sub(lambda m: mark+m.group()+r"{\1c&HFFFFFF&}",line) for line in lines)
        elif len(lines)==2:
            text=lines[0]+r"\N"+mark+lines[1]
        else:
            prefix,sep,last=lines[0].rpartition(" ")
            text=prefix+sep+mark+last
        width=max(map(largura_linha,lines))
        size=min(76 if formato=="horizontal" else 100,int((w-220)/max(1,width)))
        if size < 56:
            raise ValueError(f"Encurte a legenda em {clock(a)} para leitura no celular")
        events.append(f"Dialogue: 0,{clock(a)},{clock(b)},NZ,,0,0,0,,{{\\fs{size}}}{text}\n")
    out.write_text(header+"".join(events),encoding="utf-8")

def cadencia(path, fps):
    """Confere PTS por pacote e intervalo entre quadros-chave; não prova poses nativas."""
    if fps <= 0:
        return {"cfr": False, "gop_segundos": None}
    packets = json.loads(subprocess.check_output(
        ["ffprobe","-v","error","-select_streams","v:0","-show_packets",
         "-show_entries","packet=pts_time,flags","-of","json",str(path)])).get("packets",[])
    if not packets or any(p.get("pts_time") in (None,"N/A") for p in packets):
        return {"cfr": False, "gop_segundos": None}
    pts = sorted(float(p["pts_time"]) for p in packets)
    step = 1/fps
    cfr = (all(abs((b-a)-step)<=.001 for a,b in zip(pts,pts[1:]))
           and all(abs(t-pts[0]-i*step)<=.0011 for i,t in enumerate(pts)))
    keys = sorted(float(p["pts_time"]) for p in packets if "K" in p.get("flags",""))
    gop = max(b-a for a,b in zip(keys,keys[1:]+[pts[-1]+step])) if keys and abs(keys[0]-pts[0])<=.001 else None
    return {"cfr": cfr, "gop_segundos": round(gop,6) if gop is not None else None}

def orientacao_ok(v):
    return v.get("sample_aspect_ratio") in ("1:1",None,"N/A") and not any(
        float(s.get("rotation",0))%360 for s in v.get("side_data_list",[])) and not float(v.get("tags",{}).get("rotate",0))%360

def aac_apto(video,a,sec):
    if not a or (a.get("codec_name"),a.get("sample_rate"),a.get("channels"))!=("aac","48000",2):
        return False
    if abs(float(a.get("start_time",1)))>.001 or abs(float(a.get("duration",0))-sec)>.04:
        return False
    med=medir(str(video))
    return abs(med["input_i"]+14)<=.5 and np.isfinite(med["input_tp"]) and med["input_tp"]<=-1


def conversao_srgb(v):
    """Converter a curva dos originais ply2d antes de declarar BT.709."""
    if v.get("color_transfer")!="iec61966-2-1":
        return ""
    if v.get("color_space")!="bt709" or v.get("color_primaries")!="bt709" or v.get("color_range") not in ("tv","pc"):
        raise ValueError("Fonte sRGB sem matriz BT.709, primárias ou faixa compatíveis. Conferir o original")
    return "zscale=matrix=709:primaries=709:transfer=709:range=limited,"


def finaliza(video, trilha, voz, srt, perfil, pasta, tmp, destaques=None, formato="vertical", prova=False):
    w,h=dimensoes(formato)
    v,a,sec=probe(video)
    if v is None or v["width"]*h!=v["height"]*w:
        raise ValueError(f"Forneça uma composição {formato} proporcional a {w}×{h} no motor")
    if v.get("color_transfer") in {"smpte2084", "arib-std-b67"} or v.get("color_primaries") == "bt2020":
        raise ValueError("Exporte uma cópia SDR do motor com mapeamento de tons antes de finalizar")
    if not orientacao_ok(v):
        raise ValueError("Exporte pixels quadrados sem rotação no motor")
    rate=Fraction(v["avg_frame_rate"])
    fps=float(rate)
    timing=cadencia(video,fps)
    if not timing["cfr"] or fps<=0 or (fps>=29.9 and not any(abs(fps-r)<.09 for r in (30,60))):
        raise ValueError("Forneça fonte CFR com cadência compatível; não converter para 60 fps artificialmente")
    if not prova and not trilha and not a:
        raise ValueError("Falta áudio. Use --mix com a trilha e os efeitos sincronizados")
    if perfil=="pixel" and w%v["width"] and v["width"]%w:
        raise ValueError("Pixel art requer escala inteira. Ajuste a resolução no motor")
    cor=conversao_srgb(v)
    if prova and (trilha or voz):
        raise ValueError("Prova visual não aceita mixagem ou voz")
    copiar_audio=not (prova or trilha or voz) and aac_apto(video,a,float(v.get("duration",sec)))
    if not prova and not copiar_audio:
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
    vf=cor+f"scale={w}:{h}:flags={PERFIS[perfil][0]}:out_color_matrix=bt709:out_range=tv,setsar=1,format=yuv420p,setparams=range=limited:colorspace=bt709:color_primaries=bt709:color_trc=bt709"
    target_fps = 30 if fps < 29.9 else fps
    if 0 < fps < 29.9:
        vf+=",fps=30"
    if srt:
        ass(srt,sec,tmp/"legenda.ass",destaques,formato,fps=target_fps)
        vf+=",ass=legenda.ass"
    encode=["-vf",vf,"-c:v","libx264","-preset","fast","-threads",6,"-crf","18",
            "-profile:v","high","-g",round(target_fps*2),"-color_range","tv","-colorspace","bt709",
            "-color_trc","bt709","-color_primaries","bt709"]
    if (not srt and fps>=29.9 and v["codec_name"]=="h264" and v["width"]==w and v.get("pix_fmt")=="yuv420p"
            and v.get("profile")=="High" and v.get("color_range")=="tv" and v.get("sample_aspect_ratio")=="1:1"
            and timing["gop_segundos"] is not None and timing["gop_segundos"]<=2.01
            and all(v.get(k)=="bt709" for k in ("color_space","color_primaries","color_transfer"))):
        encode=["-c:v","copy"]
    output=pasta/("NZ-prova-muda.mp4" if prova else "NZ-final.mp4")
    audio_args=["-an"]
    entradas=["-i",video]
    if copiar_audio:
        audio_args=["-map","0:a:0","-c:a","copy"]
    elif not prova:
        # Corrigir a partir do WAV, nunca recomprimir o AAC. Medir de novo no MP4.
        gain = 0.18
        for attempt in range(2):
            aac = tmp/f"audio-{attempt}.m4a"
            run(*FF,"-i",tmp/"mix_norm.wav","-af",
                "apad,aresample=192000,alimiter=limit=0.69:attack=4:release=60:level=0:latency=1,"
                f"aresample=48000,volume={gain}dB","-t",sec,"-c:a","aac","-ar",48000,"-ac",2,"-b:a","256k",aac)
            result = medir(str(aac))
            error = -14 - result["input_i"]
            headroom = -1.25 - result["input_tp"]
            if not np.isfinite(error) or (abs(error)<=.5 and headroom>=0):
                break
            gain += round(min(headroom, error, 2.0), 2)
        entradas.extend(["-i",aac])
        audio_args=["-map","1:a:0","-c:a","copy"]
    run(*FF,*entradas,"-map","0:v:0",*audio_args,*encode,
        "-bsf:v","h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1",
        "-t",sec,"-movflags","+faststart",output,cwd=tmp)
    (pasta/"origem.json").write_text(json.dumps({
        "aac_original":copiar_audio,"prova_muda":prova,"srgb_convertido":bool(cor),"curva_fonte":v.get("color_transfer"),
        "quadros_fonte":v.get("nb_frames"),"formato":formato,"fps_fonte":str(rate),"fps_entrega":target_fps,
        "duplicacao_cadencia":fps<29.9,"video_copiado":encode==["-c:v","copy"],
        "poses_nativas_verificadas":False,"destaques_explicitos":destaques is not None
    },indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
    return output


def validar_proxy(path, master, n, formato="vertical"):
    w,h=dimensoes(formato,720)
    v,a,sec=probe(path)
    if not v:
        return {"falhas":["Sem imagem"]}
    erros=[]
    rate=Fraction(v["avg_frame_rate"])
    timing=cadencia(path,float(rate))
    if (v["width"],v["height"])!=(w,h):
        erros.append(f"Resolução fora de {w}×{h}")
    if (v.get("codec_name")!="h264" or v.get("profile")!="High" or v.get("pix_fmt")!="yuv420p"
            or v.get("sample_aspect_ratio")!="1:1" or not orientacao_ok(v)):
        erros.append("Revisar H.264 High, 4:2:0, SAR e orientação")
    if v.get("color_range")!="tv" or any(v.get(k)!="bt709" for k in ("color_space","color_transfer","color_primaries")):
        erros.append("Revisar BT.709 e faixa limitada")
    if not timing["cfr"] or rate!=Fraction(master["avg_frame_rate"]) or v.get("nb_frames")!=str(n):
        erros.append("Cadência ou contagem diferente do master")
    if timing["gop_segundos"] is None or timing["gop_segundos"]>2.01:
        erros.append("Revisar GOP")
    if "duration" not in master or abs(float(v.get("duration",sec))-float(master["duration"]))>.001:
        erros.append("Duração de vídeo diferente do master")
    if not a or (a.get("codec_name"),a.get("sample_rate"),a.get("channels"))!=("aac","48000",2):
        erros.append("Revisar AAC estéreo 48 kHz")
    if a and (any(k not in track for track in (a,v) for k in ("start_time","duration"))
              or abs(float(a["start_time"])-float(v["start_time"]))>.04
              or abs(float(a["duration"])-float(v["duration"]))>=.085):
        erros.append("Revisar sincronismo de áudio")
    return {"resolucao":[v["width"],v["height"]],"fps":str(rate),"quadros":v.get("nb_frames"),
            "duracao":sec,**timing,"falhas":erros}


def gerar_proxy(video,perfil,pasta,v,n,formato):
    w,h=dimensoes(formato,720)
    path=pasta/"celular.mp4"
    # Copiar o AAC mantém a medição do master. Aceitar outras fontes para diagnóstico.
    _,a,_=probe(video)
    audio=["-c:a","copy"] if not a or a.get("codec_name")=="aac" else ["-c:a","aac","-ar",48000,"-ac",2]
    run(*FF,"-i",video,"-map","0:v:0","-map","0:a:0?","-vf",f"scale={w}:{h}:flags="+PERFIS[perfil][0],
        "-c:v","libx264","-preset","veryfast","-crf",22,"-threads",4,"-profile:v","high",
        "-g",max(1,round(2*Fraction(v["avg_frame_rate"]))),"-fps_mode","passthrough",
        *audio,"-movflags","+faststart",path)
    return validar_proxy(path,v,n,formato)


def revisar(video, perfil, estilo, pasta, formato="vertical"):
    w,h=dimensoes(formato)
    x,y=dimensoes(formato,90)
    v,a,sec=probe(video)
    if not v:
        raise ValueError("Sem vídeo")
    erros=[]
    def check(ok, msg):
        if not ok:
            erros.append(msg)
    check((v["width"],v["height"])==(w,h),f"Resolução fora de {w}×{h}")
    check(v.get("codec_name")=="h264" and v.get("pix_fmt")=="yuv420p","Codificação fora de H.264 4:2:0")
    check(v.get("profile")=="High","Perfil H.264 fora de High")
    check(v.get("color_range")=="tv","Revisar faixa limitada de cor")
    check(v.get("sample_aspect_ratio")=="1:1" and orientacao_ok(v),"Revisar SAR/rotação")
    check(all(v.get(k)=="bt709" for k in ("color_space","color_primaries","color_transfer")),"Revisar conversão BT.709")
    fps=float(Fraction(v["avg_frame_rate"]))
    timing=cadencia(video,fps)
    check(timing["cfr"],"Cadência variável ou PTS ausente")
    check(timing["gop_segundos"] is not None and timing["gop_segundos"]<=2.01,"GOP acima de 2 segundos ou indeterminado")
    check(any(abs(fps-rate)<.09 for rate in [30,60]),"Revisar cadência de entrega 30/60 fps")
    check(bool(a),"Sem áudio")
    lu=peak=None
    if a:
        check(a.get("codec_name")=="aac" and a.get("sample_rate")=="48000" and a.get("channels")==2,
              "Áudio fora de AAC estéreo 48 kHz")
        check(abs(float(a.get("duration",sec))-float(v.get("duration",sec)))<.085,"Durações diferentes")
        med=medir(str(video))
        lu,peak=med["input_i"],med["input_tp"]
        if not np.isfinite(lu) or not np.isfinite(peak):
            erros.append("Áudio silencioso ou sem medição válida. Revisar mixagem")
        else:
            check(abs(lu+14)<=.5,"Volume fora da faixa de −14 LUFS")
            check(peak<=-1,"Pico acima de −1 dBTP")
    # Duas miniaturas em memória. Um quadro uniforme exige inspeção, não diagnóstico automático.
    uniformes=[]; paradas=[]; anterior=None; n=hold=0
    with subprocess.Popen([*FF,"-i",str(video),"-an","-vf",f"scale={x}:{y},format=gray","-fps_mode","passthrough",
                           "-f","rawvideo","-"],stdout=subprocess.PIPE) as proc:
        while True:
            chunk=proc.stdout.read(x*y)
            if not chunk:
                break
            if len(chunk)!=x*y:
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
    proxy=gerar_proxy(video,perfil,pasta,v,n,formato)
    erros.extend("Celular — "+msg for msg in proxy["falhas"])
    run(*FF,"-i",video,"-vf",f"fps=2,scale={2*x}:{2*y},tile=6x6:padding=2","-q:v",2,pasta/"folha-%03d.jpg")
    data={"schema_version":3,"formato":formato,"proxy":proxy,"estilo":estilo,"perfil":perfil,"quadros":n,"fps":fps,"duracao":sec,
          "video":{"profile":v.get("profile"),"color_range":v.get("color_range"),"sar":v.get("sample_aspect_ratio"),**timing},
          "audio":{"codec":a.get("codec_name"),"sample_rate":a.get("sample_rate"),"channels":a.get("channels")} if a else None,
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
    ap.add_argument("--formato",choices=("vertical","horizontal"),default="vertical")
    ap.add_argument("--estilo",required=True,help="Nome do estilo no catálogo NZ")
    ap.add_argument("--perfil",choices=PERFIS,help="Opcional para IDs do catálogo NZ")
    ap.add_argument("--saida",type=Path,required=True)
    ap.add_argument("--mix",type=Path,help="Substitui o áudio da entrada por música e efeitos já sincronizados")
    ap.add_argument("--voz",type=Path,help="Voz já alinhada, com redução automática do fundo")
    ap.add_argument("--srt",type=Path,help="Usar somente sobre imagem sem legenda")
    ap.add_argument("--destaques",type=Path,help="JSON com uma palavra-chave por legenda, na ordem do SRT")
    ap.add_argument("--somente-qa",action="store_true")
    ap.add_argument("--prova-muda",action="store_true",help="Cria cópia de revisão sem som. QA sempre bloqueado")
    args=ap.parse_args()
    if args.perfil is None:
        try:
            args.perfil=perfil_catalogo(args.estilo)
        except ValueError as exc:
            ap.error(str(exc))
    if args.prova_muda and (args.mix or args.voz or args.somente_qa):
        ap.error("--prova-muda é incompatível com --mix, --voz e --somente-qa")
    if args.destaques and not args.srt:
        ap.error("--destaques requer --srt")
    if args.somente_qa and (args.mix or args.voz or args.srt or args.destaques):
        ap.error("--somente-qa não altera mídia")
    src=args.video.resolve(strict=True)
    out=args.saida.resolve()
    for p in (args.mix,args.voz,args.srt,args.destaques):
        if p and not p.is_file():
            ap.error(f"Entrada ausente {p}")
    out.mkdir(parents=True,exist_ok=False)
    with tempfile.TemporaryDirectory(dir=out) as folder:
        if not args.somente_qa:
            src=finaliza(src,args.mix.resolve() if args.mix else None,args.voz.resolve() if args.voz else None,
                         args.srt,args.perfil,out,Path(folder),args.destaques,args.formato,args.prova_muda)
        return revisar(src,args.perfil,args.estilo,out,args.formato)
if __name__=="__main__":
    try:
        raise SystemExit(main())
    except subprocess.CalledProcessError as erro:
        raise SystemExit(erro.returncode)
