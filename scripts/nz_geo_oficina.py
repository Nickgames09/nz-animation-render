"""Cliente opcional da oficina. Usa o transporte de nz_geo_submit e o gateway da NZ.
O envio explícito cria somente um JSON público. Sem voz, tokens novos ou publicação.
"""
import argparse, base64, json, os, re, subprocess, tempfile
from pathlib import Path
from urllib.parse import urlencode

from nz_geo_edicao import write_edit_kit
from nz_geo_gateway import (INBOX, ROOT, NATIVE, PROPOSALS, REEL_DATA, canonical, digest, read,
                            changed_request, decode,
                            history_gate, parse_history, resolve_request, normalize_proposal,
                            receipt, require)
from nz_geo_mail import stage_mail
from nz_geo_request import SLUG

REPO = "Nickgames09/nz-animation-render"
BRANCH = "integration/nz-geo-oficina"
REF = "heads/" + BRANCH
SHA = re.compile(r"[a-f0-9]{40}\Z")
WORKFLOW = ".github/workflows/nz-geo-gateway.yml"

class GitHub:
    def api(self, method, endpoint, data=None):
        cmd = ["gh", "api", "--hostname", "github.com", "--method", method,
               "repos/" + REPO + "/" + endpoint]
        if data is not None:
            cmd += ["--input", "-"]
        done = subprocess.run(cmd, input=json.dumps(data) if data is not None else None,
                              capture_output=True, text=True, timeout=90)
        if done.returncode:
            # Não ecoar respostas/credenciais do cliente.
            raise ValueError("GitHub rejeitou/indeterminou " + method + " " + endpoint
                             + "; confira autenticação e estado remoto, não reenvie às cegas")
        return json.loads(done.stdout)

    def download(self, run_id, artifact, out):
        proc = subprocess.run(["gh", "run", "download", str(run_id), "--repo", REPO,
                               "--name", artifact, "--dir", str(out)], capture_output=True,
                              text=True, timeout=180)
        if proc.returncode:
            raise ValueError("Download via gh não confirmado; veja o link do run")


def head(api):
    data = api.api("GET", "git/ref/" + REF)
    sha = data["object"]["sha"]
    if data["ref"] != "refs/" + REF or not SHA.fullmatch(sha):
        raise ValueError("Ref inesperada")
    return sha


def checkout_ok(root, sha, request_id):
    def git(*args):
        return subprocess.run(["git", "-C", str(root), *args], check=True,
                              capture_output=True, text=True, timeout=30).stdout.strip()
    if git("rev-parse", "HEAD") != sha or git("status", "--porcelain"):
        raise ValueError("Checkout precisa estar limpo, no HEAD exato da branch de revisão")
    if git("log", "-1", "--fixed-strings", "--grep=NZ Geo: " + request_id, "--format=%s"):
        raise ValueError("ID já utilizado no histórico desta ponte; não reenviar")


def run_for(api, sha):
    query = urlencode({"head_sha": sha, "branch": BRANCH, "event": "push", "per_page": 100})
    data = api.api("GET", "actions/runs?" + query)
    if data["total_count"] > len(data["workflow_runs"]):
        raise ValueError("Resultados de Actions incompletos")
    runs = [r for r in data["workflow_runs"]
            if (r["head_sha"], r["head_branch"], r["event"], r["path"]) ==
            (sha, BRANCH, "push", WORKFLOW)]
    if len(runs) > 1:
        raise ValueError("Mais de uma execução para o mesmo pedido; revisar manualmente")
    return runs[0] if runs else None


def outside(path, root):
    p = Path(path).resolve()
    if p.is_relative_to(Path(root).resolve()):
        raise ValueError("Envelope, recibo e saída precisam ficar fora do checkout")
    return p


def write_receipt(path, data):
    # Não sobrescrever recibo (mesmo após falha/timeout de envio).
    with os.fdopen(os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "w") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")



def checked_bytes(path):
    require(path.is_file() and not path.is_symlink() and path.stat().st_size <= 272*1024,
            'Use um arquivo JSON regular de até 272 KiB')
    return path.read_bytes()


def validate(raw, root=ROOT):
    inbox = root/INBOX
    previous, _ = parse_history((p.stem, p.read_bytes() if p.is_file() and not p.is_symlink()
                                and p.stat().st_size <= 272*1024 else None)
                                for p in inbox.glob('*.json'))
    x = resolve_request(raw,previous)
    history_gate(x,previous)
    req=x['pedido']
    require(not (inbox/(req['id']+'.json')).exists(), 'Este ID já foi utilizado')
    require(x['operacao'] not in ('piloto-revisao-60','check-regressao'),
            'Use um novo pedido de trabalho, sem repetir regressões')
    if req['motor'] in NATIVE:
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)/'publico.json'
            path.write_bytes(canonical({'schema':1,'destino':x['destino'],'pedido':req,'peca':x['peca']}))
            stage_mail(path, Path(tmp)/'stage', root)
    require(not (req['motor'] not in REEL_DATA and x['operacao'] in ('render','check') and receipt(x)['estado']=='blocked_adapter'),
            'Essa combinação ainda não gera vídeo. Use validar para preparar os tempos.')
    return x


def prepare(obj, dest):
    raw=canonical(obj)
    x=validate(raw)
    path=outside(dest,ROOT)
    with path.open('xb') as out:
        out.write(raw)
    return {'arquivo':str(path),'id':x['pedido']['id'],'enviado':False,'publicacao':False}


def local_receipt(x, raw, commit):
    req=x['pedido']
    return {'id':req['id'],'motor':req['motor'],'operacao':x['operacao'],'repo':REPO,'branch':BRANCH,
            'commit':commit,'request_sha256':digest(raw),'sha256_peca_canonica':digest(canonical(x['peca']))}


def request_at(api, path, commit):
    item=api.api('GET', 'contents/'+path+'?ref='+commit)
    require(item.get('type')=='file' and item.get('path')==path and item.get('encoding')=='base64'
            and 0 < item['size'] <= 272*1024, 'Pedido remoto ausente ou inválido')
    raw=base64.b64decode(''.join(item['content'].splitlines()), validate=True)
    require(len(raw)==item['size'], 'Pedido remoto incompleto')
    return raw


def recover(api, commit, recpath, *, root=ROOT):
    """Recupera o comprovante de um envio existente, inclusive pelo site do GitHub."""
    require(SHA.fullmatch(commit), 'Informe os 40 caracteres do commit')
    dest=outside(recpath,root)
    require(not dest.exists() and dest.parent.is_dir(), 'Escolha um arquivo novo para o recibo')
    run=run_for(api,commit)
    require(run and run['run_attempt']==1, 'Execução original da oficina não localizada')
    info=api.api('GET','commits/'+commit)
    require(info['sha']==commit and len(info['parents'])==1 and len(info['files'])==1,
            'Esperado um commit simples com um pedido')
    parent=info['parents'][0]['sha']
    item=info['files'][0]
    require(SHA.fullmatch(parent) and item['status']=='added', 'O envio deve adicionar um JSON')
    path=changed_request('A\t'+item['filename'])
    require(path==item['filename'], 'Caminho do pedido inválido')
    raw=request_at(api,path,commit)
    obj=read(raw)
    previous=[]
    if isinstance(obj,dict) and obj.get('schema')==3:
        base=obj.get('base')
        require(isinstance(base,str) and SLUG.fullmatch(base), 'ID de origem inválido')
        # A peça é a que existia antes do envio, mesmo se a fila já avançou.
        source=decode(request_at(api,INBOX+'/'+base+'.json',parent))
        previous.append(source)
    x=resolve_request(raw,previous)
    require(x['pedido']['id']==Path(path).stem, 'ID diferente do nome do arquivo')
    rec=local_receipt(x,raw,commit)
    write_receipt(dest,rec)
    return rec


def submit(api, raw, recpath, *, root=ROOT, verify=checkout_ok):
    x=validate(raw,root)
    req=x['pedido']
    path=outside(recpath,root)
    require(not path.exists() and path.parent.is_dir(), 'Recibo deve usar caminho novo')
    old=head(api)
    verify(root,old,req['id'])
    file=INBOX+'/'+req['id']+'.json'
    base_tree=api.api('GET','git/commits/'+old)['tree']['sha']
    tree=api.api('POST','git/trees',{'base_tree':base_tree,'tree':[
        {'path':file,'mode':'100644','type':'blob','content':raw.decode('utf-8')} ]})['sha']
    new=api.api('POST','git/commits',{'message':'NZ Geo: '+req['id'],'tree':tree,'parents':[old]})['sha']
    require(SHA.fullmatch(new),'Commit inválido')
    rec=local_receipt(x,raw,new)
    write_receipt(path,rec)
    require(head(api)==old, 'A branch mudou. Consulte o recibo antes de continuar.')
    ans=api.api('PATCH','git/refs/'+REF,{'sha':new,'force':False})
    require(ans['ref']=='refs/'+REF and ans['object']['sha']==new,'Verifique o recibo. Não repita.')
    return rec


def verify_bundle(rec, folder):
    receipt_file=folder/'receipt.json'
    require(receipt_file.is_file() and not receipt_file.is_symlink(), 'Recibo ausente')
    r=read(checked_bytes(receipt_file))
    require(r.get('git_commit')==rec['commit'] and all(r.get(k)==rec[k] for k in
            ('id','motor','operacao','request_sha256','sha256_peca_canonica')), 'Recibo divergente')
    require(r.get('publicacao') is False and r.get('qa_artistico')=='PENDENTE','Status editorial divergente')
    def verify(path,sha):
        require(path.is_file() and not path.is_symlink() and path.resolve().is_relative_to(folder.resolve())
                and path.stat().st_size > 0, 'Arquivo ausente ou inválido')
        import hashlib
        with path.open('rb') as stream:
            require(hashlib.file_digest(stream,'sha256').hexdigest()==sha, 'Hash de saída divergente')
    files=r['edicao']
    require({'peca.json','montagem.json','parecer.json'} <= set(files) <=
            {'peca.json','montagem.json','parecer.json','guia.srt','legendas.json'},'Kit incompleto')
    for name,sha in files.items():
        verify(folder/'edicao'/name,sha)
    piece=read(checked_bytes(folder/'edicao/peca.json'))
    require(digest(canonical(piece))==rec['sha256_peca_canonica'],
            'Direção diferente da original')
    # Um manifesto pode listar só parte das legendas ou um parecer de outra versão.
    # Recriar a grade em área temporária mantém intactos os originais do download.
    with tempfile.TemporaryDirectory() as tmp:
        expected=r.copy()
        write_edit_kit(tmp,{'peca':piece},expected)
        require(files.keys()==expected['edicao'].keys(), 'Kit de edição incompleto')
        for name in files:
            require((folder/'edicao'/name).read_text(encoding='utf-8')==
                    (Path(tmp)/'edicao'/name).read_text(encoding='utf-8'),
                    'O kit não corresponde ao pedido e à montagem')
    movies={'toon-pov':['master.mp4','review.mp4'],
            'toonshorts-roundfolk':['NZ-palco.mp4','NZ-palco-celular.mp4'],
            'corpo-por-dentro':['NZ-corpo-prova.mp4','NZ-corpo-celular.mp4'],
            'reel-recorte-papel':['geo-paper-pilot.mp4']}
    state=r['estado']
    if rec['operacao'] in ('render','piloto'):
        expected='pilot_rendered' if rec['operacao']=='piloto' else 'rendered'
        require(state==expected and r.get('qa_tecnico')=='PASS','Render sem aprovação técnica')
        names=['review.mp4'] if rec['motor'] in REEL_DATA else movies[rec['motor']]
        for name in names:
            key = 'review_mp4_sha256' if rec['motor'] in REEL_DATA else ('render_sha256' if state=='pilot_rendered' else name+'_sha256')
            verify(folder/name,r[key])
        require((folder/names[-1]).stat().st_size<=20_000_000,'Revisão móvel acima de 20 MB')
    else:
        require(state in ({'checked'} if rec['operacao']=='check' else {'validated','blocked_adapter'}),
                'Situação inesperada')
        names=[]
    return {'id':rec['id'],'estado':state,'videos':names,'edicao':str(folder/'edicao'),'publicacao':False}


def check_origin(rec):
    require(rec['repo']==REPO and rec['branch']==BRANCH and SHA.fullmatch(rec['commit']),
            'Origem do recibo inválida')


def track(api, rec, dest=None):
    check_origin(rec)
    run=run_for(api,rec['commit'])
    if not run:
        return {'estado':'aguardando_registro','repetir':False}
    status={'run':run['html_url'],'estado':run['status'],'conclusao':run['conclusion']}
    if dest is None:
        return status
    require(run['conclusion']=='success' and run['run_attempt']==1, 'Aguarde sucesso do pedido original')
    n=run['id']
    name=f'nz-geo-gateway-receipt-{n}-1'
    if rec['operacao']=='render':
        name={'toonshorts-roundfolk':f'nz-roundfolk-revisao-{n}-1',
              'corpo-por-dentro':'nz-corpo-prova-revisao'}.get(rec['motor'],name)
    output=outside(dest,ROOT)
    require(not output.exists() and not output.is_symlink(),'Use nova pasta privada')
    with tempfile.TemporaryDirectory(dir=output.parent) as td:
        folder=Path(td)/'conferencia'
        folder.mkdir()
        api.download(n,name,folder)
        # Multi-path artifact (Corpo) keeps the out/ prefix.
        folder=folder/'out' if name=='nz-corpo-prova-revisao' else folder
        require(not any(p.is_symlink() for p in folder.rglob('*')),'Links não permitidos')
        result=verify_bundle(rec,folder)
        folder.rename(output)
    return status|result|{'edicao':str(output/'edicao')}


def main():
    app=argparse.ArgumentParser(description=__doc__)
    subs=app.add_subparsers(dest='acao',required=True)
    for cmd in ('montar','continuar'):
        sub=subs.add_parser(cmd)
        sub.add_argument('fonte',help='Peça local ou ID anterior para continuar')
        sub.add_argument('--id',required=True)
        sub.add_argument('--operacao',required=True,choices=('validar','check','render','piloto'))
        sub.add_argument('--saida',required=True)
        if cmd=='montar':
            sub.add_argument('--slug',required=True)
        else:
            sub.add_argument('--plano',type=int)
    send=subs.add_parser('enviar')
    send.add_argument('arquivo',type=Path)
    send.add_argument('--confirmar-publico',action='store_true')
    send.add_argument('--recibo')
    recover_cli=subs.add_parser('recuperar',help='Refazer o recibo local pelo commit, sem reenviar')
    recover_cli.add_argument('commit')
    recover_cli.add_argument('--recibo',required=True)
    for cmd in ('status','receber','conferir'):
        sub=subs.add_parser(cmd)
        sub.add_argument('recibo',type=Path)
        if cmd in ('receber','conferir'):
            sub.add_argument('pasta')
    a=app.parse_args()
    if a.acao=='montar':
        raw=checked_bytes(Path(a.fonte))
        piece=read(raw)
        if piece['motor'] in PROPOSALS:
            require(a.operacao=='validar','Proposta textual exige validar')
            obj=normalize_proposal(raw,a.id,a.slug)
        else:
            obj={'schema':2,'destino':'github-public-review','operacao':a.operacao,'peca':piece,
                 'pedido':{'schema':1,'id':a.id,'peca':a.slug,'modo':piece['tipo'],'motor':piece['motor']}}
        if piece['motor'] in REEL_DATA:
            obj['origem_sha256']=digest(canonical(piece))
        return prepare(obj,a.saida)
    if a.acao=='continuar':
        obj={'schema':3,'destino':'github-public-review','id':a.id,'base':a.fonte,'operacao':a.operacao}
        if a.plano is not None:
            obj['plano_id']=a.plano
        return prepare(obj,a.saida)
    if a.acao=='enviar':
        raw=checked_bytes(outside(a.arquivo,ROOT))
        if not a.confirmar_publico:
            x=validate(raw)
            return {'valido_localmente':True,'enviado':False,'id':x['pedido']['id']}
        require(a.recibo,'Recibo obrigatório no envio público')
        return submit(GitHub(),raw,a.recibo)
    if a.acao=='recuperar':
        return recover(GitHub(),a.commit,a.recibo)
    rec=read(checked_bytes(a.recibo))
    if a.acao=='conferir':
        check_origin(rec)
        folder=outside(a.pasta,ROOT)
        require(not any(p.is_symlink() for p in folder.rglob('*')),'Links não permitidos')
        return verify_bundle(rec,folder)
    return track(GitHub(),rec,getattr(a,'pasta',None))


if __name__=='__main__':
    try:
        print(json.dumps(main(),ensure_ascii=False,indent=2))
    except (ValueError,KeyError,TypeError,AttributeError,IndexError,OSError,subprocess.SubprocessError) as exc:
        raise SystemExit(str(exc) if isinstance(exc,ValueError) else 'Falha local. Confira a entrada e o recibo antes de reenviar.')
