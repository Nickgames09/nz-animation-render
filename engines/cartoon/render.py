"""Executa avaliação única no renderer NZ existente; bloqueia qualquer falha."""
from __future__ import annotations
import argparse,json,os,re,shutil,subprocess,tempfile,time
from pathlib import Path
from preparar import prepare,load_json,sha256,REMO_VERSION,REMO_LICENSE_SHA,FPS,WIDTH,HEIGHT

def run(argv,timeout=300,**kw):
 p=subprocess.run([str(x) for x in argv],capture_output=True,text=True,timeout=timeout,**kw)
 if p.returncode:
  raise RuntimeError(f'Falha de {Path(argv[0]).name}: {(p.stdout+p.stderr)[-1800:]}')
 return p

def probe(path):
 return json.loads(run(['ffprobe','-v','error','-show_streams','-show_format','-of','json',path]).stdout)

def stream_errors(info,n):
 errors=[];streams=info.get('streams',[])
 if len(streams)!=1 or streams[0].get('codec_type')!='video':errors.append('Somente um stream visual')
 if not streams:return errors
 s=streams[0]
 if (s.get('width'),s.get('height'))!=(WIDTH,HEIGHT):errors.append('Prova deve ficar em 540×960')
 if s.get('codec_name')!='h264' or s.get('nb_frames')!=str(n) or s.get('r_frame_rate')!='30/1':errors.append('Codec/cadência/quadros divergentes')
 if any(s.get(k)!='bt709' for k in ('color_space','color_transfer','color_primaries')) or s.get('color_range')!='tv':errors.append('Remotion não entregou BT.709 limitado; não retag')
 try:d=float(info['format']['duration'])
 except (KeyError,TypeError,ValueError):d=-1
 if abs(d-n/FPS)>1/FPS:errors.append('Duração divergente')
 return errors

def verify_license(project):
 package=load_json(project/'node_modules/remotion/package.json',max_bytes=256*1024)
 if package.get('version')!=REMO_VERSION or sha256(project/'node_modules/remotion/LICENSE.md')!=REMO_LICENSE_SHA:
  raise ValueError('Versão/licença Remotion não verificada; não renderizar')

def write_receipt(out,r):
 (out/'recibo.json').write_text(json.dumps(r,ensure_ascii=False,indent=2,allow_nan=False)+'\n',encoding='utf-8')

def main_render(request,skill,browser,out):
 # Não resolver symlinks da fila antes da validação.
 request=Path(request).absolute();skill,browser,out=map(lambda p:Path(p).resolve(),(skill,browser,out))
 if out.exists() and any(out.iterdir()):raise ValueError('Saída deve estar vazia')
 out.mkdir(parents=True,exist_ok=True)
 t0=time.monotonic()
 with tempfile.TemporaryDirectory(prefix='nz-cartoon-') as td:
  project=Path(td)/'piece'
  r=prepare(request,skill,project);stage='requisitos'
  shutil.copyfile(skill/'skills/cartoon-3d-short/LICENSE',out/'LICENSE-cartoon-3d-short-MIT.txt')
  r['qa_tecnico']='BLOQUEADO';r['render_executado']=False
  try:
   if not browser.is_file() or not os.access(browser,os.X_OK):raise ValueError('Chrome local ausente; sem instalação automática')
   for tool in ('npm','node','ffmpeg','ffprobe'):
    if shutil.which(tool) is None:raise ValueError(tool+' ausente; sem instalação automática')
   stage='dependencias'
   run(['npm','ci','--ignore-scripts','--no-audit','--no-fund','--registry=https://registry.npmjs.org'],timeout=240,cwd=project)
   verify_license(project)
   shutil.copyfile(project/'node_modules/remotion/LICENSE.md',out/'LICENSE-remotion-4.0.290.md')
   r['remotion_license_sha256']=REMO_LICENSE_SHA
   stage='typecheck';run([project/'node_modules/.bin/tsc','--noEmit'],timeout=90,cwd=project)
   r['typecheck']='PASS'
   stage='render';before=time.monotonic()
   raw=out/'NZ-cartoon-avaliacao-540p.mp4'
   a,b=r['janela']
   env=dict(os.environ,NZ_CARTOON_CHROMIUM=str(browser),REMOTION_GL='swangle',REMOTION_TMP=str(project/'tmp'))
   # Exact historical renderer: only explicit browser, silence and color added.
   z=run(['node','scripts/render.mjs',raw,'--range',f'{a}-{b-1}','--scale','.5','--concurrency','2'],timeout=600,cwd=project,env=env)
   (out/'render.log').write_text(z.stdout+z.stderr,encoding='utf-8')
   r['render_executado']=True;r['segundos_render']=round(time.monotonic()-before,3)
   stage='qa';info=probe(raw);errors=stream_errors(info,r['quadros'])
   z=run(['ffmpeg','-hide_banner','-nostdin','-i',raw,'-vf','scale=270:480:flags=lanczos,freezedetect=n=-52dB:d=0.75','-an','-f','null','-'])
   pauses=re.findall(r'freeze_start:\s*([0-9.]+)',z.stderr)
   if pauses:errors.append('Detector encontrou pausa ≥0,75s')
   r['pausas_inicio_s']=[float(x) for x in pauses]
   samples=[round((r['quadros']-1)*i/5) for i in range(6)]
   sel='+'.join(f'eq(n\\,{i})' for i in samples)
   run(['ffmpeg','-v','error','-nostdin','-y','-i',raw,'-vf',f'select={sel},scale=270:480,tile=3x2:padding=4:margin=4:color=0x192238','-frames:v','1',out/'NZ-cartoon-contato.png'])
   r['video_sha256']=sha256(raw);r['amostras_folha']=[a+i for i in samples]
   (out/'info.json').write_text(json.dumps(info,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
   r['qa_tecnico']='REVISAR' if errors else 'PASS';r['falhas']=errors
  except (OSError,ValueError,RuntimeError,subprocess.TimeoutExpired) as e:
   r.update(qa_tecnico='BLOQUEADO',etapa_bloqueada=stage,falhas=[str(e)[-1800:]])
  r['segundos_total']=round(time.monotonic()-t0,3);write_receipt(out,r)
  print(r['id'],r['qa_tecnico'],'arte PENDENTE / avaliação não comercial')
  return r

if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__)
 for name in ('request','skill','browser','out'):p.add_argument(name,type=Path)
 a=p.parse_args();r=main_render(a.request,a.skill,a.browser,a.out)
 if r['qa_tecnico']!='PASS':raise SystemExit(1)
