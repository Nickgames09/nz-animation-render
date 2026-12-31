"""NZ: envio autenticado de uma peça declarativa à branch de revisão.
Sem credencial nova, sem voz/arquivo privado, sem merge/publicação. Requer checkout
limpo e gh já autorizado. O padrão é validar localmente; --enviar faz o push.
"""
import argparse
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path
from urllib.parse import urlencode

sys.dont_write_bytecode = True
from nz_geo_mail import ROUTES, stage_mail
from nz_geo_request import SLUG

ROOT = Path(__file__).resolve().parents[1]
REPO = "Nickgames09/nz-animation-render"
BRANCH = "integration/nz-geo-bridge"
REF = "heads/" + BRANCH
SHA = re.compile(r"[a-f0-9]{40}\Z")
HASH = re.compile(r"[a-f0-9]{64}\Z")
QUEUES = {
    "geo/queue/request.json": "nz-direcao-2d.yml",
    "geo/queue/check.json": "nz-direcao-2d.yml",
    "geo/queue/roundfolk.json": "nz-palco.yml",
    "geo/queue/corpo.json": "nz-geo-corpo.yml",
    "geo/queue/cartoon.json": "nz-geo-cartoon.yml",
    "geo/voice/request.json": "nz-geo-voz.yml",
}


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


def run_for(api, sha, queue):
    wf = QUEUES[queue]
    query = urlencode({"head_sha": sha, "branch": BRANCH, "event": "push", "per_page": 100})
    data = api.api("GET", "actions/runs?" + query)
    if data["total_count"] > len(data["workflow_runs"]):
        raise ValueError("Resultados de Actions incompletos")
    runs = [r for r in data["workflow_runs"]
            if (r["head_sha"], r["head_branch"], r["event"], r["path"]) ==
            (sha, BRANCH, "push", ".github/workflows/" + wf)]
    if len(runs) > 1:
        raise ValueError("Mais de uma execução para o mesmo pedido; revisar manualmente")
    return runs[0] if runs else None


def idle(api, sha):
    # Também recusar execução manual/recovery ativa na branch.
    for state in ("queued", "in_progress", "requested", "waiting", "pending"):
        data = api.api("GET", "actions/runs?" + urlencode({"branch": BRANCH, "status": state, "per_page": 1}))
        if data["total_count"]:
            raise ValueError("Actions ainda ativo na branch de revisão")
    # A consulta por caminho detecta inclusive o intervalo entre push e início do Actions.
    # Falha anterior concluída libera a fila para nova peça; não aprova o vídeo anterior.
    for queue in QUEUES:
        data = api.api("GET", "commits?" + urlencode({"sha": sha, "path": queue, "per_page": 1}))
        if len(data) != 1 or not SHA.fullmatch(data[0]["sha"]):
            raise ValueError("Fila sem histórico verificável: " + queue)
        run = run_for(api, data[0]["sha"], queue)
        if run is None or run["status"] != "completed":
            raise ValueError("Fila ocupada ou sem confirmação de conclusão: " + queue)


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


def submit(api, source, receipt_path=None, *, send=False, root=ROOT,
           stager=stage_mail, verify=checkout_ok):
    source = outside(source, root)
    if send and receipt_path is None:
        raise ValueError("--enviar exige --recibo em caminho novo, fora do checkout")
    recpath = outside(receipt_path, root) if receipt_path else None
    if recpath and (recpath.exists() or not recpath.parent.is_dir()):
        raise ValueError("Recibo existe ou pasta não existe")
    # Validação local antes de qualquer operação de escrita remota.
    with tempfile.TemporaryDirectory(prefix="nz-geo-") as tmp:
        dest = Path(tmp) / "stage"
        rec = stager(source, dest, root)
        if not send:
            return rec | {"envio": "nao_enviado", "publicacao": False}
        old = head(api)
        verify(root, old, rec["id"])
        idle(api, old)
        directory, queue, _, _ = ROUTES[rec["motor"]]
        if (directory, queue) != (rec["diretorio"], rec["fila"]):
            raise ValueError("Rota inesperada")
        plan_path = directory + "/" + rec["peca"] + ".json"
        git_commit = api.api("GET", "git/commits/" + old)
        tree = api.api("POST", "git/trees", {
            "base_tree": git_commit["tree"]["sha"],
            "tree": [{"path": path, "mode": "100644", "type": "blob", "content": data}
                     for path, data in [
                         (plan_path, (dest / (rec["peca"] + ".json")).read_text()),
                         (queue, (dest / "request.json").read_text())]],
        })["sha"]
        new = api.api("POST", "git/commits", {"message": "NZ Geo: " + rec["id"],
                                             "tree": tree, "parents": [old]})["sha"]
        if not SHA.fullmatch(new):
            raise ValueError("Commit inválido")
        # Gravar a intenção antes de mexer na ref; se a resposta se perder, consultar o SHA.
        record = rec | {"commit": new, "base": old, "branch": BRANCH, "repo": REPO}
        write_receipt(recpath, record)
        if head(api) != old:
            raise ValueError("HEAD mudou antes do envio; recibo preservado, não reenvie")
        result = api.api("PATCH", "git/refs/" + REF, {"sha": new, "force": False})
        if result["object"]["sha"] != new or result["ref"] != "refs/" + REF:
            raise ValueError("Envio não confirmado; consulte o recibo antes de reenviar")
        return record | {"envio": "confirmado", "publicacao": False}


def read_receipt(path):
    p = Path(path)
    if p.stat().st_size > 16 * 1024:
        raise ValueError("Recibo excede 16 KiB")
    rec = json.loads(p.read_text())
    if (rec.get("repo"), rec.get("branch"), rec.get("publicacao")) != (REPO, BRANCH, False):
        raise ValueError("Recibo de outra rota")
    motor = rec.get("motor")
    if motor not in ROUTES or rec.get("fila") != ROUTES[motor][1]:
        raise ValueError("Fila inválida")
    if not all(isinstance(rec.get(k), str) and SLUG.fullmatch(rec[k]) for k in ("id", "peca")):
        raise ValueError("ID/peça inválidos")
    if not SHA.fullmatch(rec["commit"]) or not HASH.fullmatch(rec["sha256_peca"]):
        raise ValueError("Hashes inválidos")
    if type(rec.get("frames")) is not int or rec["frames"] <= 0 or rec.get("fps") != ROUTES[motor][2]:
        raise ValueError("Cadência inválida")
    return rec


def status(api, rec):
    run = run_for(api, rec["commit"], rec["fila"])
    report = {"id": rec["id"], "commit": rec["commit"], "publicacao": False,
              "qa_artistico": "PENDENTE"}
    if run is None:
        return report | {"estado": "AGUARDA_ACTIONS_OU_ENVIO_NAO_CONFIRMADO"}
    url = "https://github.com/" + REPO + "/actions/runs/" + str(run["id"])
    report |= {"run_id": run["id"], "run_attempt": run["run_attempt"], "link": url,
               "status_actions": run["status"], "conclusao": run.get("conclusion")}
    if run["status"] != "completed":
        return report | {"estado": "EM_EXECUCAO"}
    if run["conclusion"] != "success":
        return report | {"estado": "BLOQUEADO_QA_OU_EXECUCAO"}
    data = api.api("GET", "actions/runs/" + str(run["id"]) + "/artifacts?per_page=100")
    if data["total_count"] > len(data["artifacts"]):
        raise ValueError("Lista de artefatos incompleta")
    artifacts = [a["name"] for a in data["artifacts"] if not a["expired"]]
    return report | {"estado": "REVISAO_TECNICA_DISPONIVEL" if artifacts else "SEM_ARTEFATO", "artefatos": artifacts}


def receive(api, rec, out, *, root=ROOT):
    # Esta verificação de recibo do proxy é específica da rota de episódio Toon-POV.
    if rec["motor"] != "toon-pov":
        raise ValueError("Download automatizado com verificação do proxy: somente Toon-POV; use status nas rotas candidatas")
    out = outside(out, root)
    if out.exists() or not out.parent.is_dir():
        raise ValueError("Saída já existe ou pasta pai ausente")
    report = status(api, rec)
    if report["estado"] != "REVISAO_TECNICA_DISPONIVEL":
        raise ValueError("Execução não aprovada tecnicamente: " + report["estado"])
    artifact = "nz-geo-revisao-" + str(report["run_id"]) + "-" + str(report["run_attempt"])
    if artifact not in report["artefatos"]:
        raise ValueError("Artefato previsto indisponível")
    with tempfile.TemporaryDirectory(prefix="nz-geo-receive-", dir=out.parent) as tmp:
        folder = Path(tmp) / "review"
        folder.mkdir()
        api.download(report["run_id"], artifact, folder)
        receipt_file = folder / "geo-receipt.json"
        source = folder / (rec["peca"] + "-peca.json")
        proxy = folder / (rec["peca"] + "-celular.mp4")
        if any(p.is_symlink() or not p.is_file() for p in (receipt_file, source, proxy)):
            raise ValueError("Arquivos esperados ausentes ou link simbólico")
        actual = json.loads(receipt_file.read_text())
        for k in ("id", "peca", "frames", "fps", "sha256_peca"):
            if actual.get(k) != rec[k]:
                raise ValueError("Recibo do Actions diverge: " + k)
        if actual.get("publicacao") is not False:
            raise ValueError("Estado do recibo inesperado")
        import hashlib
        if hashlib.sha256(source.read_bytes()).hexdigest() != rec["sha256_peca"]:
            raise ValueError("Hash da fonte diverge")
        if not 0 < proxy.stat().st_size <= 20_000_000:
            raise ValueError("Proxy vazio ou acima de 20 MB")
        folder.rename(out)
    return report | {"proxy": str(out / proxy.name), "sha256_proxy":
                     hashlib.sha256((out / proxy.name).read_bytes()).hexdigest(), "homologacao": "pendente"}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest="cmd", required=True)
    q = sub.add_parser("enviar")
    q.add_argument("envelope", type=Path)
    q.add_argument("--enviar", action="store_true", help="escrita explícita na branch de revisão")
    q.add_argument("--recibo", type=Path)
    q = sub.add_parser("status")
    q.add_argument("recibo", type=Path)
    q = sub.add_parser("receber")
    q.add_argument("recibo", type=Path)
    q.add_argument("saida", type=Path)
    a = p.parse_args()
    try:
        api = GitHub()
        if a.cmd == "enviar":
            result = submit(api, a.envelope, a.recibo, send=a.enviar)
        else:
            rec = read_receipt(a.recibo)
            result = status(api, rec) if a.cmd == "status" else receive(api, rec, a.saida)
        print(json.dumps(result, ensure_ascii=False, indent=2))
    except (OSError, ValueError, KeyError, TypeError, subprocess.SubprocessError) as e:
        p.error(str(e))


if __name__ == "__main__":
    main()
