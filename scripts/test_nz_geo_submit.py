"""Testes de transporte com GitHub simulado. Não executa motor nem faz push."""
import hashlib
import json
import tempfile
import unittest
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from nz_geo_submit import BRANCH, QUEUES, REPO, receive, status, submit

OLD, NEW, TREE = "a"*40, "b"*40, "c"*40
PIECE = '{"motor":"toon-pov"}\n'
HASH = hashlib.sha256(PIECE.encode()).hexdigest()


class FakeGH:
    def __init__(self):
        self.calls = []
        self.busy = False
        self.missing = False
        self.moved = False
        self.conclusion = "success"
        self.run_state = "completed"
        self.corrupt = False
        self.artifacts = [{"name": "nz-geo-revisao-42-1", "expired": False}]

    def api(self, method, endpoint, data=None):
        self.calls.append((method, endpoint, data))
        path, query = urlsplit(endpoint).path, parse_qs(urlsplit(endpoint).query)
        if path == "git/ref/heads/" + BRANCH:
            count = sum(m=="GET" and e==endpoint for m,e,_ in self.calls)
            return {"ref":"refs/heads/"+BRANCH, "object":{"sha":NEW if self.moved and count>1 else OLD}}
        if path == "commits":
            return [{"sha":OLD}]
        if path == "actions/runs":
            if "status" in query:
                return {"total_count": int(self.busy), "workflow_runs": []}
            if self.missing:
                return {"total_count":0, "workflow_runs":[]}
            sha=query["head_sha"][0]
            runs=[{"head_sha":sha, "head_branch":BRANCH,"event":"push",
                   "path":".github/workflows/"+wf,"status":self.run_state,
                   "conclusion":self.conclusion,"id":42,"run_attempt":1}
                  for wf in sorted(set(QUEUES.values()))]
            return {"total_count":len(runs),"workflow_runs":runs}
        if path.endswith("/artifacts"):
            return {"total_count":len(self.artifacts),"artifacts":self.artifacts}
        if path == "git/commits/"+OLD:
            return {"tree":{"sha":TREE}}
        if path == "git/trees" and method=="POST":
            return {"sha":TREE}
        if path == "git/commits" and method=="POST":
            return {"sha":NEW}
        if path == "git/refs/heads/"+BRANCH and method=="PATCH":
            return {"ref":"refs/heads/"+BRANCH, "object":{"sha":NEW}}
        raise AssertionError((method, endpoint))

    def download(self, run_id, artifact, dest):
        assert run_id==42 and artifact=="nz-geo-revisao-42-1"
        (dest/"geo-receipt.json").write_text(json.dumps(receipt()))
        (dest/"episodio-01-peca.json").write_text("corrupt" if self.corrupt else PIECE)
        (dest/"episodio-01-celular.mp4").write_bytes(b"mock proxy")


def receipt():
    return {"id":"geo-01","peca":"episodio-01","frames":1800,"fps":30,
            "motor":"toon-pov","fila":"geo/queue/request.json","diretorio":"engines/toon-pov/nz",
            "sha256_peca":HASH,"publicacao":False,"repo":REPO,"branch":BRANCH,"commit":NEW}


def stage(source, dest, root):
    dest.mkdir()
    (dest/"episodio-01.json").write_text(PIECE)
    (dest/"request.json").write_text('{"schema":1,"id":"geo-01"}\n')
    return receipt()


def verified(root, sha, identifier):
    assert sha==OLD and identifier=="geo-01"


class SubmitTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.base=Path(self.tmp.name)
        self.root=self.base/"checkout"
        self.root.mkdir()
        self.source=self.base/"envelope.json"
        self.source.write_text("{}")
        self.receipt=self.base/"receipt.json"
        self.api=FakeGH()

    def send(self, *, send=True, verify=verified):
        return submit(self.api,self.source,self.receipt,send=send,root=self.root,stager=stage,verify=verify)

    def test_dry_run_does_not_call_github(self):
        self.assertEqual(self.send(send=False)["envio"],"nao_enviado")
        self.assertFalse(self.api.calls)
        self.assertFalse(self.receipt.exists())

    def test_two_files_atomic_nonforce(self):
        rec=self.send()
        self.assertEqual(rec["commit"],NEW)
        self.assertFalse(rec["publicacao"])
        self.assertEqual(json.loads(self.receipt.read_text())["commit"],NEW)
        tree=next(d for m,e,d in self.api.calls if m=="POST" and e=="git/trees")
        self.assertEqual({x["path"] for x in tree["tree"]},
                         {"engines/toon-pov/nz/episodio-01.json","geo/queue/request.json"})
        patch=next((e,d) for m,e,d in self.api.calls if m=="PATCH")
        self.assertEqual(patch,("git/refs/heads/"+BRANCH,{"sha":NEW,"force":False}))

    def test_busy_no_write(self):
        self.api.busy=True
        with self.assertRaises(ValueError): self.send()
        self.assertFalse(any(m!="GET" for m,_,_ in self.api.calls))

    def test_run_not_visible_blocks(self):
        self.api.missing=True
        with self.assertRaises(ValueError): self.send()
        self.assertFalse(any(m!="GET" for m,_,_ in self.api.calls))

    def test_checkout_mismatch_blocks(self):
        def rejected(*args): raise ValueError("HEAD mudou")
        with self.assertRaises(ValueError): self.send(verify=rejected)
        self.assertFalse(any(m!="GET" for m,_,_ in self.api.calls))

    def test_head_changed_before_patch(self):
        self.api.moved=True
        with self.assertRaises(ValueError): self.send()
        self.assertTrue(self.receipt.exists())
        self.assertFalse(any(m=="PATCH" for m,_,_ in self.api.calls))

    def test_no_overwrite_receipt(self):
        self.receipt.write_text("prior")
        with self.assertRaises(ValueError): self.send()
        self.assertEqual(self.receipt.read_text(),"prior")
        self.assertFalse(self.api.calls)

    def test_input_inside_checkout_rejected(self):
        self.source=self.root/"envelope.json"
        with self.assertRaises(ValueError): self.send()
        self.assertFalse(self.api.calls)

    def test_status_pending_and_failed(self):
        self.api.missing=True
        self.assertEqual(status(self.api,receipt())["estado"],"AGUARDA_ACTIONS_OU_ENVIO_NAO_CONFIRMADO")
        self.api.missing=False
        self.api.run_state="queued"
        self.assertEqual(status(self.api,receipt())["estado"],"EM_EXECUCAO")
        self.api.run_state="completed"
        self.api.conclusion="failure"
        self.assertEqual(status(self.api,receipt())["estado"],"BLOQUEADO_QA_OU_EXECUCAO")

    def test_receive_only_matching_review(self):
        out=self.base/"review"
        report=receive(self.api,receipt(),out,root=self.root)
        self.assertFalse(report["publicacao"])
        self.assertEqual(report["homologacao"],"pendente")
        self.assertEqual((out/"episodio-01-celular.mp4").read_bytes(),b"mock proxy")

    def test_receive_bad_hash_blocks(self):
        self.api.corrupt=True
        out=self.base/"review"
        with self.assertRaises(ValueError): receive(self.api,receipt(),out,root=self.root)
        self.assertFalse(out.exists())

    def test_receive_failed_run_blocks(self):
        self.api.conclusion="failure"
        out=self.base/"review"
        with self.assertRaises(ValueError): receive(self.api,receipt(),out,root=self.root)
        self.assertFalse(out.exists())

    def test_expired_artifact_blocks(self):
        self.api.artifacts[0]["expired"]=True
        with self.assertRaises(ValueError): receive(self.api,receipt(),self.base/"review",root=self.root)

if __name__=="__main__":
    unittest.main()
