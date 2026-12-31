"""Benchmark CPU de locução sintética NZ, sem clonagem externa ou serviços pagos."""
import argparse, hashlib, json, math, os, re, sys, tempfile, time
from pathlib import Path

SLUG=re.compile(r'[a-z][a-z0-9_\-]{0,45}\Z')
QWEN='Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign'
QWEN_REV='5ecdb67327fd37bb2e042aab12ff7391903235d3'
CHAT='ResembleAI/Chatterbox-Multilingual-pt-br'
CHAT_REV='b3952f18bc2eaa72b9bd7c17d2c4653bcad4770d'
CHAT_BASE='ResembleAI/chatterbox'
CHAT_BASE_REV='5bb1f6ee58e50c3b8d408bc82a6d3740c2db6e18'
CHAT_CODE='ResembleAI/Chatterbox-Multilingual-TTS-pt-br'
CHAT_CODE_REV='9e515821e826e207cd617a0fdd0223899ed108ea'

def require(ok,msg):
    if not ok:raise ValueError(msg)
def slug(x):return isinstance(x,str) and bool(SLUG.fullmatch(x))
def validate(r):
    require(isinstance(r,dict) and set(r)=={'schema','id','episodio','vozes','falas'} and type(r['schema']) is int and r['schema']==1,'Pedido inválido')
    require(slug(r['id']) and slug(r['episodio']),'IDs inválidos')
    voices=r['vozes']; require(isinstance(voices,dict) and 1<=len(voices)<=6,'Elenco inválido')
    for k,v in voices.items():
        require(slug(k) and isinstance(v,dict) and set(v)=={'descricao','exaggeration','cfg'},'Voz original: descrição e controles, sem arquivos de referência')
        require(isinstance(v['descricao'],str) and 5<=len(v['descricao'])<=300,'Descrição inválida')
        require(all(type(v[n]) in (int,float) and 0<=v[n]<=1 for n in ('exaggeration','cfg')),'Controles inválidos')
    require(isinstance(r['falas'],list) and 1<=len(r['falas'])<=60,'Quantidade de falas inválida')
    end=0;ids=set()
    for f in r['falas']:
        require(isinstance(f,dict) and set(f)=={'id','personagem','texto','inicio_frame','fim_frame'},'Fala inválida')
        require(slug(f['id']) and f['id'] not in ids and isinstance(f['personagem'],str) and f['personagem'] in voices,'Plano ou personagem inválido')
        require(isinstance(f['texto'],str) and 2<=len(f['texto'])<=180,'Texto de fala inválido')
        a,b=f['inicio_frame'],f['fim_frame'];require(type(a) is int and type(b) is int and end<=a<b<=3600,'Tempos inválidos ou falas sobrepostas')
        end=b;ids.add(f['id'])
    return r

def write(path,obj):
    path.write_text(json.dumps(obj,indent=2,ensure_ascii=False,allow_nan=False)+'\n',encoding='utf8')

def load_chat_model(torch,temp):
    from huggingface_hub import snapshot_download
    code=Path(snapshot_download(CHAT_CODE,repo_type='space',revision=CHAT_CODE_REV,allow_patterns=['chatterbox/src/chatterbox/**']))
    sys.path.insert(0,str(code/'chatterbox/src'))
    from chatterbox.tts import ChatterboxTTS
    base=Path(snapshot_download(CHAT_BASE,revision=CHAT_BASE_REV,allow_patterns=['ve.pt','conds.pt']))
    weights=Path(snapshot_download(CHAT,revision=CHAT_REV,allow_patterns=['t3_pt_br.safetensors','s3gen_v3.pt','grapheme_mtl_merged_expanded_v1.json']))
    ckpt=Path(temp)/'pt-br';ckpt.mkdir()
    for name in ('ve.pt','conds.pt'):(ckpt/name).symlink_to(base/name)
    for name in ('t3_pt_br.safetensors','s3gen_v3.pt','grapheme_mtl_merged_expanded_v1.json'):(ckpt/name).symlink_to(weights/name)
    return ChatterboxTTS.from_local(ckpt,'cpu')

def load_chat(torch,temp):
    model=load_chat_model(torch,temp)
    def synth(text,voice):
        wav=model.generate(text,language_id='pt',exaggeration=voice['exaggeration'],cfg_weight=voice['cfg'],temperature=.75)
        return wav.detach().cpu().numpy().reshape(-1),model.sr
    return synth

def load_qwen(torch,temp):
    from qwen_tts import Qwen3TTSModel
    model=Qwen3TTSModel.from_pretrained(QWEN,revision=QWEN_REV,device_map='cpu',dtype=torch.float32,attn_implementation='eager')
    def synth(text,voice):
        wavs,sr=model.generate_voice_design(text=text,language='Portuguese',instruct=voice['descricao'],max_new_tokens=256)
        return wavs[0],sr
    return synth

def run(request,engine,out):
    import numpy as np
    import soundfile as sf
    import torch
    if torch.cuda.is_available():raise ValueError('Este benchmark deve usar somente CPU')
    torch.set_num_threads(4);torch.set_num_interop_threads(1)
    torch.manual_seed(20261231)
    out.mkdir(parents=True,exist_ok=False)
    data={'id':request['id'],'motor':engine,'modelo':CHAT if engine=='chatterbox' else QWEN,
          'revisao':CHAT_REV if engine=='chatterbox' else QWEN_REV,'licenca':'MIT' if engine=='chatterbox' else 'Apache-2.0',
          'dispositivo':'cpu','publicacao':False,'estado':'INCOMPLETO','falas':[],
          'limite':'Chatterbox usa voz sintética base e expressividade, não design de timbre por texto. Qwen usa descrição; identidade e sotaque exigem QA auditivo.'}
    write(out/'tempos.json',data)
    with tempfile.TemporaryDirectory() as tmp:
        t=time.perf_counter()
        synth=(load_chat if engine=='chatterbox' else load_qwen)(torch,tmp)
        data['carregamento_segundos']=round(time.perf_counter()-t,3)
        write(out/'tempos.json',data)
        total=time.perf_counter()
        for line in request['falas']:
            t=time.perf_counter();dest=out/(line['id']+'.wav')
            try:
                # Seed por personagem; nenhum áudio de referência humano.
                torch.manual_seed(20261231+sum(ord(c) for c in line['personagem']))
                with torch.inference_mode():wav,sr=synth(line['texto'],request['vozes'][line['personagem']])
                elapsed=round(time.perf_counter()-t,3)
                wav=np.asarray(wav,dtype=np.float32).reshape(-1)
                require(wav.size>0 and np.isfinite(wav).all() and np.max(np.abs(wav))>.001,'Áudio vazio/inválido')
                sf.write(dest,wav,sr,subtype='PCM_16')
                dur=wav.size/sr;slot=(line['fim_frame']-line['inicio_frame'])/30
                item={**line,'arquivo':dest.name,'taxa':sr,'duracao_audio':round(dur,3),'tempo_cpu_segundos':elapsed,
                      'rtf':round(elapsed/dur,3),'cabe_no_plano':dur<=slot,
                      'sha256':hashlib.sha256(dest.read_bytes()).hexdigest(),'estado':'REVISAR'}
            except Exception as exc:
                item={**line,'estado':'FALHOU','tempo_cpu_segundos':round(time.perf_counter()-t,3),'erro':str(exc)[:300]}
            data['falas'].append(item);write(out/'tempos.json',data)
            print(line['id'],item['estado'],item['tempo_cpu_segundos'],flush=True)
        data['total_sintese_segundos']=round(time.perf_counter()-total,3)
        data['estado']='REVISAR' if all(f['estado']=='REVISAR' for f in data['falas']) else 'INCOMPLETO'
        write(out/'tempos.json',data)
    return int(data['estado']!='REVISAR')

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('request',type=Path);p.add_argument('--motor',choices=['chatterbox','qwen'],required=True);p.add_argument('--saida',type=Path,required=True);p.add_argument('--validar',action='store_true')
    a=p.parse_args();require(a.request.stat().st_size<=65536,'Pedido grande demais')
    r=validate(json.loads(a.request.read_text(encoding='utf8')))
    if a.validar:print(f"{r['id']} | {len(r['falas'])} falas")
    else:raise SystemExit(run(r,a.motor,a.saida))
