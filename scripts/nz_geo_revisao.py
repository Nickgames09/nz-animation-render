"""Relaciona as saídas dos renderizadores nativos com o pedido validado."""
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys

from nz_geo_edicao import write_json


def check(test, reason):
    if not test:
        raise ValueError(reason)


def sha(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()


def prepare(motor):
    # Every worker checks the exact single-file diff. No request fields are shell arguments.
    subprocess.run([sys.executable, '-B', 'scripts/nz_geo_gateway.py',
                    '--before',os.environ['PREVIOUS'],'--out','gateway-out'],check=True)
    r=json.loads(Path('gateway-out/receipt.json').read_text())
    check(r['estado']=='native_ready' and r['motor']==motor and r['operacao']=='render',
          'Roteamento nativo divergente')


def complete(motor):
    source=Path('gateway-out')
    out=Path('out')
    r=json.loads((source/'receipt.json').read_text())
    check(r['estado']=='native_ready' and r['motor']==motor and r['operacao']=='render',
          'Pedido não aprovado pelo validador')
    if motor=='corpo-por-dentro':
        a=json.loads((out/'recibo.json').read_text())
        master,proxy='NZ-corpo-prova.mp4','NZ-corpo-celular.mp4'
        check(a['qa_tecnico']=='PASS' and a['id']==r['id'] and not a['falhas'],
              'QA nativo do Corpo pendente')
        check(sha(out/master)==a['master_sha256'] and sha(out/proxy)==a['proxy_sha256'],
              'Arquivo divergente do recibo do Corpo')
    elif motor=='toonshorts-roundfolk':
        a=json.loads((out/'geo-receipt.json').read_text())
        master,proxy='NZ-palco.mp4','NZ-palco-celular.mp4'
        check(all(a[k]==r[k] for k in ('id','motor','frames','fps','sha256_peca')),
              'Partes não correspondem ao pedido')
        check(sha(out/'peca.json')==r['sha256_peca'], 'Fonte do palco alterada')
    else:
        raise ValueError('Motor sem coletor')
    for name in (master,proxy):
        path=out/name
        info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams',
                        '-show_frames','-of','json',str(path)]))
        check(len(info['streams'])==1 and info['streams'][0]['codec_type']=='video',
              'Esperado um vídeo mudo')
        frames=info['frames']
        check(len(frames)==r['frames'] and all(
            abs(float(row['best_effort_timestamp_time'])-i/r['fps']) <= .0001
            for i,row in enumerate(frames)), 'Duração ou cadência divergente')
        subprocess.run(['ffmpeg','-v','error','-xerror','-i',str(path),'-f','null','-'],check=True)
        r[name+'_sha256']=sha(path)
    check((out/proxy).stat().st_size<=20_000_000,'Proxy maior que 20 MB')
    shutil.copytree(source/'edicao',out/'edicao')
    r.update(estado='rendered',qa_tecnico='PASS',arquivo_master=master,arquivo_revisao=proxy,
             qa_artistico='PENDENTE',publicacao=False,audio='mudo_aguarda_voz_privada')
    write_json(out/'receipt.json',r)


if __name__=='__main__':
    {'preparar':prepare,'concluir':complete}[sys.argv[1]](sys.argv[2])
