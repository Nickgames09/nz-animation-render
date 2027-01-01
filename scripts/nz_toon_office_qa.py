"""Toon-POV office runner-only, fail-closed QA. No video generation, network or install."""
import argparse, hashlib, json, math, os, re, subprocess, sys
from pathlib import Path
from fractions import Fraction
FPS=30
STRICT_FILTER='freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10:pic_th=0.98'
HEX=re.compile(r'[0-9a-f]{32}\Z')
def require(ok, reason):
    if not ok: raise ValueError(reason)
def regular(p):
    require(p.is_file() and not p.is_symlink() and p.resolve()==p.absolute(),'arquivo de QA ausente/não regular')
    return p
def read(p): return json.loads(regular(p).read_text(encoding='utf-8'))
def sha_file(p):
    with regular(p).open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def digest_sequence(seq):return hashlib.sha256(('\n'.join(seq)+'\n').encode()).hexdigest()
def canonical(x):return (json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(',',':'),allow_nan=False)+'\n').encode()
def stage_evidence(stage,r):
    require(stage.is_dir() and not stage.is_symlink() and stage.resolve()==stage.absolute(),'stage inválido')
    require(not (stage/'voice').exists() and not (stage/'voice').is_symlink(),'voz privada não permitida')
    p=read(stage/'roteiro.json');piece=read(stage/'piece.json');clock=read(stage/'voice.json')
    n=r['frames'];mode=r['modo']
    require(r['motor']=='toon-pov' and r['fps']==FPS and type(n) is int and ((mode=='prova' and 1<=n<=900) or (mode=='episodio' and 1800<=n<=3600)) and r['estado'] in ('validated','checked') and r['operacao'] in ('render','check','check-regressao'),'recibo sem contrato de stage')
    require(p['motor']=='toon-pov' and p['tipo']==mode and hashlib.sha256(canonical(p)).hexdigest()==r['sha256_peca_canonica'],'direção preparada divergente')
    require(piece['fps']==FPS and type(piece['fps']) is int and piece['formats']==['9:16'] and piece['cutLead']==0 and piece['music'] is False and 'duration' not in piece,'clock/voz preparados divergentes')
    require(clock['estimated'] is True and type(clock['duration']) in (int,float) and clock['duration']==n/FPS and len(clock['lines'])==len(p['planos']),'guia estimado divergente')
    offset=0
    for line,shot in zip(clock['lines'],p['planos']):
        f=shot['frames'];require(type(f) is int and f>0 and line['id']==shot['id'] and line['t0']==offset/FPS and line['t1']==(offset+f)/FPS,'intervalo de plano divergente')
        offset+=f
    require(offset==n,'total preparado divergente')
    return {'frames':n,'fps':FPS,'duration':n/FPS,'shot_count':len(clock['lines']),'clock':'estimated_native_integer_30','piece_sha256':r['sha256_peca_canonica']}
def decoded_evidence(log,n,w,h):
    tb=re.findall(r'^#tb 0: ([1-9]\d{0,9}/[1-9]\d{0,9})\s*$',log,re.M)
    require(len(tb)==1 and len(re.findall(r'^#dimensions 0: '+str(w)+'x'+str(h)+r'\s*$',log,re.M))==1,'framemd5 dimensão/timebase divergente')
    unit=Fraction(tb[0])
    hashes=[]
    for line in log.splitlines():
        if not line.strip() or line.startswith('#'):continue
        a=[x.strip() for x in line.split(',')]
        require(len(a)==6 and HEX.fullmatch(a[-1]) is not None and all(re.fullmatch(r'\d+',x) for x in a[:5]),'linha framemd5 inválida')
        vals=list(map(int,a[:5]));k=len(hashes)
        require(vals[0]==0 and vals[1]*unit==vals[2]*unit==Fraction(k,FPS) and vals[3]*unit==Fraction(1,FPS) and vals[4]>0,'grid framemd5 divergente')
        hashes.append(a[-1])
    require(len(hashes)==n and len(set(hashes))==n,'quadros decodificados faltantes/repetidos')
    return {'frames':len(hashes),'decoded_unique':len(set(hashes)),'adjacent_equal':sum(a==b for a,b in zip(hashes,hashes[1:])),'decoded_sequence_sha256':digest_sequence(hashes)}
def source_file_evidence(p,n):
    require(p.is_dir() and not p.is_symlink() and p.resolve()==p.absolute(),'diretório nativo inválido')
    names=[f'f{i:05d}.jpg' for i in range(n)]
    require(sorted(q.name for q in p.iterdir())==names,'arquivos JPEG nativos incompletos/extras')
    hashes=[sha_file(p/name) for name in names]
    require(len(set(hashes))==n,'arquivos JPEG nativos repetidos')
    return {'source_file_count':n,'source_file_unique':len(set(hashes)),'source_file_sequence_sha256':digest_sequence(hashes)}
def freeze_evidence(log):
    require(not re.search(r'freeze_(?:start|end|duration):|black_(?:start|end|duration):',log),'freeze/black detectado no gate estrito')
    return {'freeze_starts':0,'black_starts':0}
def media_evidence(meta,timing,log,n,w,h,bt709):
    streams=meta['streams'];require(len(streams)==1,'stream extra/ausente')
    s=streams[0];require(s['codec_type']=='video' and [s['width'],s['height']]==[w,h] and s['r_frame_rate']=='30/1' and s['avg_frame_rate']=='30/1' and int(s['nb_frames'])==n,'dimensão/cadência/contagem divergente')
    d=float(meta['format']['duration']);require(math.isfinite(d) and abs(d-n/FPS)<=.002,'duração divergente')
    pts=[float(x['best_effort_timestamp_time']) for x in timing['frames']]
    require(len(pts)==n and all(math.isfinite(x) and abs(x-i/FPS)<=.000002 for i,x in enumerate(pts)),'PTS fora do grid CFR')
    steps=[b-a for a,b in zip(pts,pts[1:])]
    require(all(abs(x-1/FPS)<=.000002 for x in steps),'passo de PTS fora de CFR')
    color=[s.get(k) for k in ('color_space','color_primaries','color_transfer','color_range')]
    if bt709:require(color==['bt709','bt709','bt709','tv'],'metadados BT709/TV divergentes')
    else:require(color[0]=='bt470bg' and color[3] in ('tv','pc') and all(x in (None,'unknown','unspecified') for x in color[1:3]),'origem SDR canvas divergente')
    return dict(decoded_evidence(log,n,w,h),dimensions=[w,h],duration=d,pts_min=min(steps,default=0),pts_max=max(steps,default=0),fps=FPS,color=color,streams=1)
def call(args):
    # Never include private file names or payload output in the error/receipt.
    p=subprocess.run(args,capture_output=True,text=True,timeout=600)
    require(p.returncode==0,'decodificação/probe de QA falhou')
    return p.stdout,p.stderr
def md5(input_args):
    return call(['ffmpeg','-hide_banner','-nostdin','-xerror','-v','info',*input_args,'-map','0:v:0','-vf',STRICT_FILTER,'-an','-fps_mode','passthrough','-f','framemd5','-'])
def probe(path,*args):
    a,_=call(['ffprobe','-v','error',*args,'-of','json',str(regular(path))]);return json.loads(a)
def run_export(stage,source,out):
    rp=out/'receipt.json';r=read(rp);require(r['estado']=='checked' and r.get('check_nativo') is True and r['operacao']=='render' and r.get('publicacao') is False and r.get('qa_artistico')=='PENDENTE','export sem check autorizado')
    summary=stage_evidence(stage,r);n=summary['frames'];p=stage/'frames-9x16'
    # All files must exist before any pass is recorded. Native pixels never go to artifacts.
    raw=source_file_evidence(p,n)
    log,events=md5(['-framerate','30','-start_number','0','-i',str(p/'f%05d.jpg')])
    raw.update(decoded_evidence(log,n,1080,1920),**freeze_evidence(events))
    evidence={'native_jpg':raw}
    for name,path,w,h,bt709 in [('source.mp4',source,1080,1920,False),('master.mp4',out/'master.mp4',1080,1920,True),('review.mp4',out/'review.mp4',720,1280,True)]:
        meta=probe(path,'-show_streams','-show_format')
        timing=probe(path,'-select_streams','v:0','-show_entries','frame=best_effort_timestamp_time','-show_frames')
        log,events=md5(['-i',str(path)])
        a=media_evidence(meta,timing,log,n,w,h,bt709);a.update(freeze_evidence(events),sha256=sha_file(path))
        evidence[name]=a
    require((out/'review.mp4').stat().st_size<=20000000,'proxy supera orçamento de revisão')
    # Retain old gate and independently verify it was actually passed.
    old=read(out/'movimento.json');require(old.get('estado')=='SEM_ALERTA_DETECTADO' and old.get('eventos')==[] and old.get('publicar') is False,'gate editorial anterior não passou')
    qa={'status':'technical_pass','clock':summary,'checks':evidence,'qa_artistico':'PENDENTE','publicacao':False,'native_only':True,'roi':'não fixo: enquadramentos da direção variam; revisão artística obrigatória'}
    (out/'native-qa.json').write_text(json.dumps(qa,indent=2,allow_nan=False)+'\n')
    r.update(estado='rendered',qa_tecnico='PASS',qa_artistico='PENDENTE',publicacao=False,audio='mudo_aguarda_voz_privada')
    for name in ('master.mp4','review.mp4'):r[name+'_sha256']=evidence[name]['sha256']
    r['native_qa_sha256']=sha_file(out/'native-qa.json')
    rp.write_text(json.dumps(r,ensure_ascii=False,indent=2,allow_nan=False)+'\n')
    print('Toon oficina: QA técnico nativo passou; revisão artística PENDENTE.')
def main():
    a=argparse.ArgumentParser(description=__doc__);s=a.add_subparsers(dest='op',required=True)
    st=s.add_parser('stage');st.add_argument('stage',type=Path);st.add_argument('receipt',type=Path)
    ex=s.add_parser('export');ex.add_argument('stage',type=Path);ex.add_argument('source',type=Path);ex.add_argument('out',type=Path)
    x=a.parse_args()
    try:
        if x.op=='stage':print(json.dumps(stage_evidence(x.stage,read(x.receipt))))
        else:
            require(os.environ.get('GITHUB_ACTIONS')=='true' and os.environ.get('RUNNER_ENVIRONMENT')=='github-hosted' and os.environ.get('RUNNER_OS')=='Linux' and os.environ.get('GITHUB_REPOSITORY')=='Nickgames09/nz-animation-render','decodificação permitida somente no runner padrão GitHub da NZ')
            run_export(x.stage,x.source,x.out)
    except (ValueError,TypeError,KeyError,IndexError,OSError,subprocess.SubprocessError) as err:
        # Errors containing paths, source text or OS messages are redacted.
        print('QA Toon bloqueado: '+(str(err) if type(err) is ValueError and not isinstance(err,json.JSONDecodeError) and not any(t in str(err) for t in ("'","/","\\","line ","column ")) else 'falha de contrato/decodificação'),file=sys.stderr);return 2
    return 0
if __name__=='__main__':sys.exit(main())
