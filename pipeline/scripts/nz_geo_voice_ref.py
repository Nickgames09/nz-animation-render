"""A/B Chatterbox PT-BR com referências sintéticas diferentes; não aceita voz humana."""
import argparse, hashlib, json, math, shutil, tempfile, time
from pathlib import Path
from nz_geo_tts import CHAT, CHAT_REV, load_chat_model, require, validate as validate_v1, write

PRESETS={'nick':{'pm_alex','pm_santa'},'mira':{'pf_dora'}}

def digest(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def validate(r):
    require(isinstance(r,dict) and set(r)=={'schema','id','episodio','vozes','variantes','falas'} and type(r['schema']) is int and r['schema']==2,'Schema 2 necessário')
    v=r['variantes']
    require(isinstance(v,dict) and set(v)=={'baixo','alto'} and all(type(x) in (int,float) for x in v.values()) and .15<=v['baixo']<v['alto']<=1.2,'Exaggeration baixo/alto inválidos')
    voices=r['vozes'];require(isinstance(voices,dict) and set(voices)==set(PRESETS),'Referências separadas Nick e Mira obrigatórias')
    converted={}
    for person,voice in voices.items():
        require(isinstance(voice,dict) and set(voice)=={'descricao','cfg','referencia'},'Voz precisa de referência sintética')
        ref=voice['referencia']
        require(isinstance(ref,dict) and set(ref)=={'fonte','preset','texto','velocidade'},'Não aceitar URL, arquivo de voz humana nem terceiros')
        require(ref['fonte']=='kokoro_preset' and ref['preset'] in PRESETS[person],'Preset sintético PT-BR incompatível com personagem')
        require(isinstance(ref['texto'],str) and 45<=len(ref['texto'])<=250,'Texto de referência inadequado')
        require(type(ref['velocidade']) in (int,float) and .85<=ref['velocidade']<=1.15,'Velocidade inválida')
        converted[person]={'descricao':voice['descricao'],'cfg':voice['cfg'],'exaggeration':.5}
    validate_v1({'schema':1,'id':r['id'],'episodio':r['episodio'],'vozes':converted,'falas':r['falas']})
    return r

def references(request,modeldir,out):
    import numpy as np
    import soundfile as sf
    from kokoro_onnx import Kokoro
    out.mkdir(parents=True,exist_ok=False)
    t=time.perf_counter()
    kokoro=Kokoro(str(modeldir/'kokoro-v1.0.onnx'),str(modeldir/'voices-v1.0.bin'))
    rows={}
    for person,v in request['vozes'].items():
        ref=v['referencia'];start=time.perf_counter()
        audio,sr=kokoro.create(ref['texto'],voice=ref['preset'],speed=ref['velocidade'],lang='pt-br')
        audio=np.asarray(audio).reshape(-1)
        require(np.isfinite(audio).all() and 3<=len(audio)/sr<=20 and np.max(np.abs(audio))>.001,'Referência sintética inválida')
        path=out/(person+'.wav');sf.write(path,audio,sr,subtype='PCM_16')
        rows[person]={'preset':ref['preset'],'sha256':digest(path),'duracao':round(len(audio)/sr,3),
          'geracao_segundos':round(time.perf_counter()-start,3),'fonte':'Kokoro-82M/ONNX Apache-2.0, voz sintética de estoque'}
    require(rows['nick']['sha256']!=rows['mira']['sha256'],'Referências idênticas')
    write(out/'referencias.json',{'vozes':rows,'total_segundos':round(time.perf_counter()-t,3),'publicacao':False})

def generate(request,refs,out):
    import numpy as np
    import soundfile as sf
    import torch
    require(not torch.cuda.is_available(),'Apenas CPU')
    torch.set_num_threads(4);torch.set_num_interop_threads(1)
    report=json.loads((refs/'referencias.json').read_text())
    for person,voice in request['vozes'].items():
        row=report['vozes'][person]
        require(row['preset']==voice['referencia']['preset'] and row['sha256']==digest(refs/(person+'.wav')),'Referência não corresponde à ficha')
    require(report['vozes']['nick']['sha256']!=report['vozes']['mira']['sha256'],'Referências idênticas')
    out.mkdir(parents=True,exist_ok=False)
    shutil.copytree(refs,out/'referencias')
    data={'id':request['id'],'modelo':CHAT,'revisao':CHAT_REV,'licenca':'MIT','dispositivo':'cpu',
          'referencias':report,'variantes':{},'publicacao':False,'estado':'INCOMPLETO'}
    write(out/'tempos.json',data)
    with tempfile.TemporaryDirectory() as tmp:
        started=time.perf_counter();model=load_chat_model(torch,tmp)
        data['carregamento_segundos']=round(time.perf_counter()-started,3)
        conds={}; fingerprints={}
        for person in request['vozes']:
            t=time.perf_counter()
            model.prepare_conditionals(str(refs/(person+'.wav')),exaggeration=.5)
            conds[person]=model.conds
            fp=hashlib.sha256(model.conds.t3.speaker_emb.detach().cpu().numpy().tobytes()).hexdigest()
            fingerprints[person]={'embedding_sha256':fp,'condicionamento_segundos':round(time.perf_counter()-t,3)}
        require(fingerprints['nick']['embedding_sha256']!=fingerprints['mira']['embedding_sha256'],'Embeddings idênticos')
        data['condicionamento']=fingerprints
        write(out/'tempos.json',data)
        for variant,ex in request['variantes'].items():
            folder=out/variant;folder.mkdir()
            v={'exaggeration':ex,'falas':[]};data['variantes'][variant]=v
            total=time.perf_counter()
            for line in request['falas']:
                person=line['personagem'];voice=request['vozes'][person]
                t=time.perf_counter()
                try:
                    torch.manual_seed(20261231+sum(ord(c) for c in person+line['id']))
                    model.conds=conds[person]
                    with torch.inference_mode():
                        wav=model.generate(line['texto'],language_id='pt',exaggeration=ex,cfg_weight=voice['cfg'],temperature=.75)
                    elapsed=round(time.perf_counter()-t,3)
                    wav=wav.detach().cpu().numpy().reshape(-1);sr=model.sr
                    require(wav.size and np.isfinite(wav).all() and np.max(np.abs(wav))>.001,'Áudio inválido')
                    filename=folder/(line['id']+'.wav');sf.write(filename,wav,sr,subtype='PCM_16')
                    dur=wav.size/sr
                    item={**line,'arquivo':filename.name,'duracao_audio':round(dur,3),'tempo_cpu_segundos':elapsed,
                        'rtf':round(elapsed/dur,3),'cabe_no_plano':dur<=(line['fim_frame']-line['inicio_frame'])/30,
                        'referencia_sha256':report['vozes'][person]['sha256'],'sha256':digest(filename),'estado':'REVISAR'}
                except Exception as exc:item={**line,'estado':'FALHOU','erro':str(exc)[:300],'tempo_cpu_segundos':round(time.perf_counter()-t,3)}
                v['falas'].append(item);write(folder/'tempos.json',v);write(out/'tempos.json',data)
                print(variant,line['id'],item['estado'],item['tempo_cpu_segundos'],flush=True)
            v['total_sintese_segundos']=round(time.perf_counter()-total,3);write(folder/'tempos.json',v)
            write(out/'tempos.json',data)
    data['estado']='REVISAR' if all(f['estado']=='REVISAR' for v in data['variantes'].values() for f in v['falas']) else 'INCOMPLETO'
    write(out/'tempos.json',data)
    return int(data['estado']!='REVISAR')

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('request',type=Path)
    p.add_argument('--etapa',choices=['validar','referencias','sintetizar'],required=True)
    p.add_argument('--modeldir',type=Path);p.add_argument('--refs',type=Path);p.add_argument('--saida',type=Path)
    a=p.parse_args();require(a.request.stat().st_size<=65536,'Pedido grande demais')
    r=validate(json.loads(a.request.read_text(encoding='utf8')))
    if a.etapa=='validar':print(f"{r['id']} | {len(r['falas'])} falas | 2 referências | 2 intensidades")
    elif a.etapa=='referencias':references(r,a.modeldir,a.saida)
    else:raise SystemExit(generate(r,a.refs,a.saida))
