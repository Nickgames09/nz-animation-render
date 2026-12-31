"""Renderiza uma janela curta do próprio lowrender.js pinado (sem áudio/browser)."""
from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import time

from preparar import prepare, sha256, FPS, NATIVE_W, NATIVE_H

BYTES_PER_FRAME=NATIVE_W*NATIVE_H*3


def run(argv,timeout=300,env=None):
    r=subprocess.run([str(x) for x in argv],capture_output=True,text=True,timeout=timeout,env=env)
    if r.returncode:
        raise RuntimeError(f'Falhou {Path(argv[0]).name}: {(r.stdout+r.stderr)[-1600:]}')
    return r


def ffprobe(path):
    return json.loads(run(['ffprobe','-v','error','-show_streams','-show_format','-of','json',path]).stdout)


def validate_stream(info,n,w,h):
    errors=[]
    streams=info.get('streams',[])
    def check(c,msg):
        if not c:errors.append(msg)
    check(len(streams)==1 and streams[0].get('codec_type')=='video','Somente um stream visual, sem áudio')
    if not streams:return errors
    s=streams[0]
    check(s.get('codec_name')=='h264','Codec H264')
    check((s.get('width'),s.get('height'))==(w,h),'Resolução')
    check(s.get('nb_frames')==str(n),'Contagem de quadros')
    check(s.get('r_frame_rate')=='60/1','FPS nativo')
    check(all(s.get(k)==v for k,v in {'color_range':'tv','color_space':'bt709','color_transfer':'bt709','color_primaries':'bt709'}.items()),'Cor BT.709 limitada')
    try:duration=float(info['format']['duration'])
    except (TypeError,ValueError,KeyError):duration=-1
    check(abs(duration-n/FPS)<=1/FPS,'Duração')
    return errors


def freeze_periods(log,duration):
    periods=[];start=None
    for key,value in re.findall(r'freeze_(start|end):\s*([0-9.]+)',log):
        if key=='start':
            start=float(value)
        elif start is not None:
            periods.append([start,float(value)]);start=None
    if start is not None:periods.append([start,duration])
    return periods


FONT=set("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789><- ÁÉÍÓÚÂÊÔÃÕÇ")
def validate_label_geometry(meta,a,b):
    """Mesmas zonas de rótulo do verificador pinado, sem dependência numpy."""
    problems=[]
    for r in meta.get('rotulos',[]):
        q0,q1=r['q']
        if q1<a or q0>=b:continue
        s,(x,y),w=r['s'],r['pos'],r['w']
        if set(s)-FONT or len(s)>16 or x<12 or x+w>258 or not 46<=y<=420 or (q1-q0-len(s)/.8)/FPS<.5:
            problems.append('Rótulo ilegível/fora da zona: '+s);continue
        for line in r['linhas']:
            ax,ay=line[2:4]
            if ax is None or ay is None or not(4<=ax<=266 and 20<=ay<=470) or (x-3<ax<x+w+3 and y-4<ay<y+11):
                problems.append('Alvo fora de quadro ou coberto: '+s);break
    return problems

def exact_magenta(data):
    # RGB24: ignora sequências que cruzam dois pixels.
    i=0;count=0
    while True:
        i=data.find(b'\xff\x00\xff',i)
        if i<0:return count
        if i%3==0:count+=1
        i+=1


def audit_raw(path,n):
    if Path(path).stat().st_size!=BYTES_PER_FRAME*n:
        raise ValueError('Quantidade de bytes de quadro nativo divergente')
    magenta=0
    with Path(path).open('rb') as f:
        for _ in range(n):magenta+=exact_magenta(f.read(BYTES_PER_FRAME))
    return magenta


def render_request(request,engine,out):
    request=Path(request).absolute() # preservar symlink para load_json rejeitar
    engine,out=map(lambda p:Path(p).resolve(),(engine,out))
    if out.exists() and any(out.iterdir()):raise ValueError('Saída deve estar vazia')
    out.mkdir(parents=True,exist_ok=True)
    t0=time.monotonic()
    with tempfile.TemporaryDirectory(prefix='nz-corpo-') as td:
        folder=Path(td); project=folder/'corpo';raw=folder/'frames.rgb'
        receipt=prepare(request,engine,project)
        shutil.copyfile(engine/'LICENSE',out/'LICENSE-reel-corpo-por-dentro.txt')
        a,b=receipt['janela'];n=b-a
        lr=project/'kit/lowrender.js';hf=project/'hf'
        meta=folder/'rotulos.json'
        run(['node',lr,hf,folder/'meta-frame.rgb',a,a],timeout=90,env={**os.environ,'JSON_OUT':str(meta)})
        label_errors=validate_label_geometry(json.loads(meta.read_text()),a,b)
        before=time.monotonic()
        run(['node',lr,hf,raw,a,b-1],timeout=600)
        native_time=time.monotonic()-before
        magenta=audit_raw(raw,n)
        # Uma amostra repetida independentemente para detectar estado oculto no motor.
        mid=(a+b-1)//2
        ref=folder/'repeat.rgb';run(['node',lr,hf,ref,mid,mid],timeout=90)
        with raw.open('rb') as stream:
            stream.seek((mid-a)*BYTES_PER_FRAME);repeat=ref.read_bytes()==stream.read(BYTES_PER_FRAME)
        master=out/'NZ-corpo-prova.mp4';proxy=out/'NZ-corpo-celular.mp4'
        # Native RGB is the pinned canvas palette (sRGB). Preserve sharp integer
        # 4x nearest upscale, then convert transfer/matrix/range to actual video BT.709.
        color='zscale=matrixin=gbr:rangein=full:primariesin=709:transferin=iec61966-2-1:matrix=709:range=limited:primaries=709:transfer=709'
        base=['ffmpeg','-v','error','-nostdin','-y','-f','rawvideo','-pixel_format','rgb24',
              '-video_size',f'{NATIVE_W}x{NATIVE_H}','-framerate',str(FPS),'-i',raw,'-an']
        tags=['-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709']
        codec=['-c:v','libx264','-preset','fast','-threads','4','-pix_fmt','yuv420p','-movflags','+faststart']
        run(base+['-vf','scale=1080:1920:flags=neighbor,format=gbrp,'+color+',format=yuv420p,setsar=1']+codec+['-crf','18']+tags+[master],timeout=300)
        # Cellular proxy is 720p (noninteger pixel enlargement), nearest to avoid
        # blurring the pixel style. Master is exact integer enlargement.
        run(['ffmpeg','-v','error','-nostdin','-y','-i',master,'-an','-vf','scale=720:1280:flags=neighbor,setsar=1']+codec+['-crf','23','-maxrate','1800k','-bufsize','3600k']+tags+[proxy])
        info=ffprobe(master);pinfo=ffprobe(proxy)
        errors=validate_stream(info,n,1080,1920)+validate_stream(pinfo,n,720,1280)+label_errors
        if magenta:errors.append('Encontrado RGB magenta de erro na grade nativa')
        if not repeat:errors.append('Amostra nativa não determinística')
        freeze=run(['ffmpeg','-hide_banner','-nostdin','-i',master,'-vf','scale=270:480:flags=neighbor,freezedetect=n=-52dB:d=0.75','-an','-f','null','-']).stderr
        pauses=freeze_periods(freeze,n/FPS)
        if pauses:errors.append('Pausa >= 0,75s no diagnóstico')
        # Seis amostras, sempre incluem primeiro e último quadro.
        samples=[round((n-1)*i/5) for i in range(6)]
        sel='+'.join(f'eq(n\\,{i})' for i in samples)
        contact=out/'NZ-corpo-contato.png'
        run(['ffmpeg','-v','error','-nostdin','-y','-i',master,'-vf',
             f'select={sel},scale=270:480:flags=neighbor,tile=3x2:padding=4:margin=4:color=0x192238',
             '-frames:v','1',contact])
        receipt.update({
          'renderizador':'kit/lowrender.js','raw_sha256':sha256(raw),
          'segundos_render_nativo':round(native_time,3),
          'segundos_total':round(time.monotonic()-t0,3),
          'magenta_exato_pixels':magenta,'amostra_repetida':mid,'determinismo_amostra':repeat,
          'pausas_s':pauses,'amostras_folha':[a+i for i in samples],
          'qa_tecnico':'PASS' if not errors else 'REVISAR','falhas':errors,
          'master_sha256':sha256(master),'proxy_sha256':sha256(proxy)
        })
        (out/'info.json').write_text(json.dumps(info,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
        (out/'recibo.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2,allow_nan=False)+'\n',encoding='utf-8')
        print(f'{receipt["id"]}: {n} quadros/{n/FPS:.2f}s, grade 270×480 @60fps; QA {receipt["qa_tecnico"]}; arte PENDENTE')
        return receipt


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('request',type=Path)
    parser.add_argument('engine',type=Path)
    parser.add_argument('out',type=Path)
    args=parser.parse_args()
    r=render_request(args.request,args.engine,args.out)
    if r['falhas']:raise SystemExit(1)
