"""Preparação e finalização privada das falas da Geo. Nada é enviado ao GitHub."""
import argparse, array, hashlib, json, math, runpy, subprocess, sys, tempfile, wave
from pathlib import Path
from nz_falas import guia, pcm, sincronizar
from loudness import medir

ROOT=Path(__file__).resolve().parents[2]
RATE=48000
FPS=30
ALLOWED={'.wav','.mp3','.m4a','.ogg','.flac'}

def digest(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def private(path):
    path=path.resolve()
    if path.is_relative_to(ROOT):raise ValueError('Guarde áudios e revisão fora do checkout Git')
    return path

def write_json(path,data):
    path.write_text(json.dumps(data,indent=2,ensure_ascii=False,allow_nan=False)+'\n',encoding='utf8')

def decode(path):
    b=subprocess.check_output(['ffmpeg','-v','error','-nostdin','-xerror','-i',str(path),
        '-map','0:a:0','-ac','1','-ar',str(RATE),'-f','s16le','-'])
    samples=array.array('h');samples.frombytes(b)
    if sys.byteorder!='little':samples.byteswap()
    return samples

def prepare(source,clips,dest):
    clips=private(clips);dest=private(dest)
    plan=json.loads(source.read_text(encoding='utf8'))
    stage=runpy.run_path(str(ROOT/'engines/toon-pov/nz/preparar.py'))
    frames=stage['validate'](plan)
    cues=list(guia(plan))
    if not cues:raise ValueError('Marque os planos falados')
    files={}
    for path in clips.iterdir():
        if not path.is_file() or path.is_symlink() or path.suffix.lower() not in ALLOWED:
            raise ValueError('Somente um áudio autorizado por plano')
        if path.stem in files:raise ValueError('Áudio duplicado para '+path.stem)
        files[path.stem]=path
    if set(files)!={cue['id'] for cue in cues}:raise ValueError('Lista de áudios difere das falas do guia')
    samples=array.array('h',[0])*(frames*RATE//FPS)
    starts=0
    for shot in plan['planos']:
        count=shot['frames']*RATE//FPS
        if shot.get('fala'):
            voice=decode(files[shot['id']])
            if not voice or len(voice)>count:raise ValueError('Fala não cabe no plano: '+shot['id'])
            offset=min(round(shot['boca'][0][0]*RATE),count-len(voice))
            samples[starts+offset:starts+offset+len(voice)]=voice
        starts+=count
    dest.mkdir(parents=True,exist_ok=False)
    dry=dest/'voz-seca.wav'
    with wave.open(str(dry),'wb') as w:
        w.setparams((1,2,RATE,0,'NONE','not compressed'))
        if sys.byteorder!='little':samples.byteswap()
        w.writeframes(samples.tobytes())
    synced=sincronizar(plan,pcm(dry))
    stage['validate'](synced)
    direction=dest/'direcao-sync.json';write_json(direction,synced)
    report={'sha256_direcao_origem':digest(source),'sha256_direcao_sync':digest(direction),
            'sha256_voz_privada':digest(dry),'frames':frames,'fps':FPS,'falas':len(cues),
            'publicacao':False,'metodo':'energia 20ms; revisão fonética/artística pendente'}
    write_json(dest/'recibo-privado.json',report)
    write_json(dest/'guia-real.json',list(guia(synced)))
    return report

def verify_render(private_receipt,action_receipt):
    if (action_receipt.get('sha256_peca')!=private_receipt['sha256_direcao_sync']
            or action_receipt.get('frames')!=private_receipt['frames']
            or action_receipt.get('fps')!=FPS or action_receipt.get('publicacao') is not False):
        raise ValueError('O render não corresponde à direção sincronizada, ou não é revisão privada')

def gain(voice,stem,below):
    vi=medir(str(voice))['input_i'];si=medir(str(stem))['input_i']
    if not math.isfinite(vi) or not math.isfinite(si):raise ValueError('Pista silenciosa ou nível inválido')
    return min(0,vi-below-si)

def finalize(work,master,action_receipt,music,effects,dest):
    from nz_acabamento import probe
    work=private(work);music=private(music);effects=private(effects);dest=private(dest)
    receipt=json.loads((work/'recibo-privado.json').read_text())
    verify_render(receipt,json.loads(action_receipt.read_text()))
    dry=work/'voz-seca.wav'
    if digest(dry)!=receipt['sha256_voz_privada'] or digest(work/'direcao-sync.json')!=receipt['sha256_direcao_sync']:
        raise ValueError('Áudio ou direção alterados após sincronização')
    v,a,duration=probe(master);sec=receipt['frames']/FPS
    if not v or v.get('nb_frames')!=str(receipt['frames']) or abs(duration-sec)>.04 or a:
        raise ValueError('Master deve ser o render mudo exato')
    if any(v.get(k)!='bt709' for k in ('color_space','color_primaries','color_transfer')):
        raise ValueError('Master não convertido para BT.709')
    for stem in (music,effects):
        _,s,d=probe(stem)
        if not s or abs(d-sec)>.12:raise ValueError('Música e efeitos precisam ter a duração da imagem')
    gm,ge=gain(dry,music,18),gain(dry,effects,10)
    with tempfile.TemporaryDirectory() as td:
        bed=Path(td)/'fundo.wav'
        subprocess.run(['ffmpeg','-v','error','-nostdin','-i',str(music),'-i',str(effects),'-filter_complex',
            f'[0:a]volume={gm:.2f}dB,aresample=48000[m];[1:a]volume={ge:.2f}dB,aresample=48000[e];[m][e]amix=inputs=2:normalize=0:duration=first',
            '-t',str(sec),'-ac','2','-c:a','pcm_f32le',str(bed)],check=True)
        result=subprocess.run([sys.executable,str(ROOT/'pipeline/scripts/nz_acabamento.py'),str(master),
            '--mix',str(bed),'--voz',str(dry),'--perfil','recorte','--estilo','toon-pov','--saida',str(dest)])
        if result.returncode:raise ValueError('QA final requer revisão; consulte QA.json')
    report=medir(str(dest/'NZ-final.mp4'))
    if abs(report['input_i']+14)>.5 or report['input_tp']> -1:raise ValueError('LUFS/true peak fora do alvo')
    write_json(dest/'geo-audio-qa-privado.json',{'lufs':report['input_i'],'dbtp':report['input_tp'],
        'ganho_musica_db':gm,'ganho_efeitos_db':ge,'arte':'PENDENTE','publicacao':False})
    return dest/'NZ-final.mp4'

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);sub=p.add_subparsers(dest='cmd',required=True)
    a=sub.add_parser('preparar');a.add_argument('plano',type=Path);a.add_argument('falas',type=Path);a.add_argument('saida',type=Path)
    a=sub.add_parser('finalizar');a.add_argument('trabalho',type=Path);a.add_argument('master',type=Path);a.add_argument('recibo',type=Path)
    a.add_argument('musica',type=Path);a.add_argument('efeitos',type=Path);a.add_argument('saida',type=Path)
    a=p.parse_args()
    print(prepare(a.plano,a.falas,a.saida) if a.cmd=='preparar' else finalize(a.trabalho,a.master,a.recibo,a.musica,a.efeitos,a.saida))
