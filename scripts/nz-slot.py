"""Limite por etapa para chamar comandos fixos e revisados do workflow NZ em Linux."""
import argparse,json,os,signal,subprocess,time
from pathlib import Path

def executar(pasta,cmd,timeout):
    pasta.mkdir(parents=True,exist_ok=False)
    estado=pasta/'estado.json'
    inicio=time.monotonic()
    def registrar(status,rc):
        estado.write_text(json.dumps(dict(status=status,codigo=rc,segundos=round(time.monotonic()-inicio,2),publicacao=False))+'\n')
    registrar('iniciado',None)
    with (pasta/'execucao.log').open('wb') as log:
        try:
            proc=subprocess.Popen(cmd,stdout=log,stderr=subprocess.STDOUT,start_new_session=True)
        except OSError:
            registrar('erro ao iniciar',127)
            return 127
        try:
            rc=proc.wait(timeout=timeout)
        except subprocess.TimeoutExpired:
            for sig in (signal.SIGTERM,signal.SIGKILL):
                try: os.killpg(proc.pid,sig)
                except ProcessLookupError: break
                if sig==signal.SIGTERM: time.sleep(.5)
            proc.wait()
            registrar('tempo esgotado',124)
            return 124
    rc=rc if rc>=0 else 128-rc
    registrar('etapa concluída' if rc==0 else 'falha',rc)
    return rc

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('slot',choices=['09h','12h30','17h','20h'])
    p.add_argument('etapa',choices=['render','qa'])
    p.add_argument('segundos',type=int)
    p.add_argument('comando',nargs=argparse.REMAINDER)
    a=p.parse_args()
    if not a.comando or not 1<=a.segundos<=7200: p.error('Comando ou prazo inválido')
    if a.etapa=='render' and os.getenv('GITHUB_ACTIONS')!='true': p.error('Motor original somente no Actions')
    raise SystemExit(executar(Path('controle')/a.slot/a.etapa,a.comando,a.segundos))
