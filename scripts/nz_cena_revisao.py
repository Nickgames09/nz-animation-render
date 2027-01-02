"""Reconciliar envelope local com o artefato privado do executor NZ Cena."""
import json, sys, tempfile, zipfile
from pathlib import Path
from nz_entrega import audit

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'tools/nz-cena-office-candidate'))
from intake import stage, load_regular, need, digest, BRANCH
from bundle import status

def revisar(pedido, pacote, commit, run, destino):
    out=Path(destino).resolve()
    need(not out.is_relative_to(ROOT),'Saída privada obrigatória')
    with tempfile.TemporaryDirectory() as td, zipfile.ZipFile(pacote) as z:
        files=z.infolist()
        need(len(files)<=50 and sum(f.file_size for f in files)<=40_000_000
             and len(z.namelist())==len(set(z.namelist())),'Pacote inválido')
        tmp=Path(td)
        s=stage(load_regular(Path(pedido)),ROOT/'tools/nz-cena-props-proof',
                ROOT/'engines/claude-roblox-gallery',tmp/'stage')
        def read(name):
            return json.loads(z.read(name))
        r=read('receipt.json')
        need(r['git_commit']==commit and r['estado']=='rendered' and r['qa_tecnico']=='PASS'
             and r['publicacao'] is False and r['office_route_active'] is False
             and r['qa_artistico']=='PENDENTE','Estado ou origem inválida')
        for key in ('id','motor','request_sha256','sha256_peca_canonica','engine_request_sha256','fps','frames'):
            need(s[key]==r[key],'Divergência em '+key)
        hashes={'review.mp4':r['review_mp4_sha256'],'folha.jpg':r['folha_sha256']}
        for group in ('edicao','qa'):
            for name,h in r[group].items():
                need(Path(name).name==name,'Nome de arquivo inválido')
                hashes[group+'/'+name]=h
        need(set(z.namelist())==set(hashes)|{'receipt.json'},'Arquivos divergentes')
        for name,h in hashes.items():
            need(digest(z.read(name))==h,'Hash divergente em '+name)
        prov=read('qa/provenance.json')
        status(s,prov,read('qa/receipt.json'),read('qa/source-qa.json'),read('qa/acting-qa.json'))
        need(prov['engine_checkout_head']==commit and
             prov['file_sha256']['nz-cena.mp4']==r['review_mp4_sha256'],'Origem do render divergente')
        video=tmp/'review.mp4'
        video.write_bytes(z.read('review.mp4'))
        need(video.stat().st_size<=20_000_000,'Proxy acima do limite')
        result=audit(video,'galeria',BRANCH,commit,int(run),out)
        need(result['quadros']==result['distintos']==240 and not result['audio'],'Quadros ou áudio divergentes')
        for name in ('review.mp4','receipt.json','folha.jpg','edicao/parecer.json','edicao/montagem.json','edicao/peca.json'):
            (out/Path(name).name).write_bytes(z.read(name))
        return result
