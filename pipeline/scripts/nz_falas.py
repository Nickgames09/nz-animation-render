"""Interface offline de gravação da Geo para o rig 2D. Nunca envia a voz."""
import argparse
import array
from copy import deepcopy
import json
import math
from pathlib import Path
import subprocess
import sys

FPS = 30
RATE = 16000
WIN = 320


def guia(plan):
    inicio = 0
    for plano in plan['planos']:
        fim = inicio + plano['frames']
        if plano.get('fala'):
            yield dict(id=plano['id'], pessoa=plano['fala'], texto=plano['texto'],
                       inicio=round(inicio/FPS,4), fim=round(fim/FPS,4),
                       marcas=[[round(inicio/FPS+a,4),round(inicio/FPS+b,4)]
                               for a,b in plano['boca']])
        inicio=fim


def pcm(audio):
    raw=subprocess.check_output(['ffmpeg','-nostdin','-v','error','-xerror','-i',
        str(audio.resolve(strict=True)),'-map','0:a:0','-ac','1','-ar',str(RATE),'-f','s16le','-'])
    buf=array.array('h')
    buf.frombytes(raw)
    if sys.byteorder!='little':
        buf.byteswap()
    return buf


def activity(samples):
    """Intervalos de energia relativa a cada fala, sem cortar o som nem mudar o tempo."""
    rms=[]
    for i in range(0,len(samples),WIN):
        chunk=samples[i:i+WIN]
        rms.append(math.sqrt(sum(n*n for n in chunk)/len(chunk)))
    if not rms or max(rms)<120:
        raise ValueError('Fala ausente ou inaudível')
    floor=max(60,max(rms)*.085)
    starts=[]
    for j,r in enumerate(rms):
        if r < floor:
            continue
        if starts and j-starts[-1][1] <= 3:
            starts[-1][1]=j+1
        else:
            starts.append([j,j+1])
    out=[[round(i*WIN/RATE,4),min(round(j*WIN/RATE,4),len(samples)/RATE)]
         for i,j in starts if j-i>=4]
    if not out:
        raise ValueError('Sem sílaba sustentada')
    return out


def sincronizar(plan,samples):
    out=deepcopy(plan)
    frames=sum(p['frames'] for p in plan['planos'])
    if abs(len(samples)/RATE-frames/FPS)>1/FPS:
        raise ValueError('Duração da voz guia diferente da imagem por mais de um quadro')
    if not any(p.get('fala') for p in plan['planos']):
        raise ValueError('Marque o intérprete nas cenas faladas antes de sincronizar')
    t=0
    for p in out['planos']:
        start=round(t*RATE/FPS)
        t+=p['frames']
        clip=samples[start:round(t*RATE/FPS)]
        if not p.get('fala'):
            if clip and max(map(abs,clip))>600:
                raise ValueError('Som fora dos planos de fala. Confira a pista isolada em '+p['id'])
            continue
        if p['fala'] not in {a['id'] for a in p['atores']}:
            raise ValueError('Intérprete ausente em '+p['id'])
        try:
            marks=activity(clip)
        except ValueError as exc:
            raise ValueError(p['id']+' — '+str(exc)) from exc
        marks[-1][1]=min(marks[-1][1],p['frames']/FPS)
        p['boca']=marks
        if p.get('escolha') and p.get('escolha_entrada',0)<marks[-1][1]+.08:
            p['escolha_entrada']=round(marks[-1][1]+.08,4)
    return out


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('plano',type=Path)
    parser.add_argument('--voz',type=Path,help='Pista seca completa, com silêncio fora das falas')
    parser.add_argument('--saida',type=Path,help='Cópia nova do roteiro com as marcas para o rig')
    args=parser.parse_args()
    if bool(args.voz)!=bool(args.saida):
        parser.error('Informe voz e saída juntas, ou apenas o plano para consultar o guia')
    plan=json.loads(args.plano.read_text(encoding='utf8'))
    if args.voz:
        plan=sincronizar(plan,pcm(args.voz))
        with args.saida.open('x',encoding='utf8') as stream:
            json.dump(plan,stream,ensure_ascii=False,indent=2)
            stream.write('\n')
    print(json.dumps({'falas':list(guia(plan)),'publicar':False,
        'limite':'Abertura da boca por intensidade e pausa. Conferir atuação e sincronismo com a Geo.'},
        ensure_ascii=False,indent=2))


if __name__=='__main__':
    main()
