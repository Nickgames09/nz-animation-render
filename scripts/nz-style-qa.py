#!/usr/bin/env python3
"""Check the NZ style ledger against the existing inventory; no render or network."""
import argparse, csv, runpy
from collections import Counter
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
STATES={"catalogado_pendente","render_em_andamento","prova_tecnica_visual","adaptacao_2_5d_em_revisao","adaptacao_em_revisao","revisao_artistica_reprovada","bloqueado","homologado_modelo"}
def validate(path):
    inventory=runpy.run_path(str(ROOT/"scripts/nz-inventario.py"))
    ids={i for i,g,t,p in inventory["itens"]() if t=="estilo"}
    assert len(ids)==83, "inventário de estilo mudou: revisar IDs"
    with open(path,encoding="utf-8",newline="") as f: rows=list(csv.DictReader(f,delimiter="\t"))
    actual=[r["id"] for r in rows]
    if len(actual)!=len(set(actual)) or set(actual)!=ids:
        raise ValueError("IDs duplicados, ausentes ou extras")
    for r in rows:
        if r["status"] not in STATES:raise ValueError(f'{r["id"]}: status inválido')
        if r["publicacao"]!="false":raise ValueError(f'{r["id"]}: registro não autoriza publicação')
        if r["status"] in {"render_em_andamento","prova_tecnica_visual","adaptacao_2_5d_em_revisao","adaptacao_em_revisao","revisao_artistica_reprovada","homologado_modelo"}:
            if not r["workflow_run"].isdigit() or not r["branch"].startswith("test/"):raise ValueError(f'{r["id"]}: evidência de prova ausente')
        if r["status"]=="homologado_modelo":
            if (r["qa_arte"],r["qa_audio"],r["aceite_modelo"])!=("aprovado","aprovado","aprovado_explicito"):
                raise ValueError(f'{r["id"]}: falta QA artístico, áudio ou aceite explícito do Nicolas')
        if r["status"]=="revisao_artistica_reprovada" and r["qa_arte"]!="reprovada":raise ValueError(f'{r["id"]}: reprovação não registrada')
    return rows
def main():
    p=argparse.ArgumentParser();p.add_argument("--ledger",type=Path,default=ROOT/"docs/NZ-STYLE-VALIDACAO.tsv");p.add_argument("--next",action="store_true");a=p.parse_args()
    rows=validate(a.ledger)
    counts=Counter(r["status"] for r in rows)
    print(f"{len(rows)} IDs únicos; {counts['homologado_modelo']} homologados; {dict(sorted(counts.items()))}")
    if a.next:
        ranks={"game-and-retro":0,"3d-and-cinematic":1,"animation-skills":2,"animated-shorts":3}
        for r in sorted((r for r in rows if r["status"]=="catalogado_pendente"),key=lambda r:(ranks.get(r["familia"],9),r["id"]))[:6]:
            print(r["id"],r["familia"])
if __name__=="__main__":main()
