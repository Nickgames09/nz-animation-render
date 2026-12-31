"""Geo paper pilot: immutable provenance gate, only plan 4 until a director is implemented."""
import argparse, copy, csv, hashlib, json, math, shutil, subprocess, sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
SOURCE_SHA="fceab618c451292cf4a01dfde1fe7684ccc745585f50b224781595e683fa74ac"
SOURCE_COMMIT="54e2743bcd40e0c97151c8a4358c55f5f81e768d"
SOURCE_BLOB="0f79637b55a6d0eeb5826be98a5971dc7e4d6ced"
PIN="abb8f8b0849714fe220bf7a8c49b4e00b6e96079"
PLAN_IDS={4}
INTERVAL_SHA="40327a5d66164e6d644787afe7d2f63c5d18f59b90703797e80c0d15c6f02e00"
FIELDS=("id","frames","acao","fundo","camera","texto","destaque","elementos")
def canonical(obj):
    return json.dumps(obj,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
def digest(data): return hashlib.sha256(data).hexdigest()
def normalized(doc):
    result=copy.deepcopy(doc)
    for p in result["planos"]:
        if isinstance(p["camera"],str):
            p["camera"]={"plano":"declarativo","move":p["camera"]}
        # This pilot has no actor poses; preserve all actual actions/text, omit only
        # incompatible actor entries rather than fabricating poses for comparison.
        if any(not isinstance(a,dict) or "pose" not in a for a in p.get("atores",[])):
            p.pop("atores",None)
    return result
def extract(raw,plan_id,refs,compare):
    if plan_id not in PLAN_IDS: raise ValueError("Plano sem direção implementada; piloto bloqueado")
    if digest(raw)!=SOURCE_SHA: raise ValueError("Hash do JSON completo não confere")
    d=json.loads(raw)
    if (d["motor"],d["tipo"],d["fps"],d["total_frames"])!=("reel-recorte-papel","episodio-autonomia",30,2162):
        raise ValueError("Contrato da Geo divergente")
    pts=d["planos"]
    if [p["id"] for p in pts]!=list(range(1,13)) or any(type(p["frames"]) is not int or p["frames"]<=0 for p in pts) or sum(p["frames"] for p in pts)!=2162:
        raise ValueError("Contagem de frames inválida")
    report=compare(normalized(d),[normalized(x) if "planos" in x else x for x in refs])
    if report["comparados"]<7 or report["alertas"] or report["estado"]!="SEM_COINCIDENCIA_DETECTADA":
        raise ValueError("Originalidade exige revisão")
    p=pts[plan_id-1]; offset=sum(q["frames"] for q in pts[:plan_id-1])
    visual={k:p[k] for k in FIELDS}
    interval={"start_frame":offset,"end_frame_exclusive":offset+p["frames"],"frames":p["frames"],"fps":30,"plan_id":plan_id}
    manifest={"mode":"geo-paper-pilot","source_sha256":SOURCE_SHA,"source_commit":SOURCE_COMMIT,"source_blob":SOURCE_BLOB,
      "interval":interval,"visual":visual,"interval_sha256":digest(canonical({"source_sha256":SOURCE_SHA,"interval":interval,"visual":visual})),
      "originalidade":{"estado":report["estado"],"comparados":report["comparados"],"publicar":False,"scope":"JSON completo, não só piloto; revisão humana obrigatória"},
      "publication":False,"audio":False}
    if manifest["interval_sha256"]!=INTERVAL_SHA: raise ValueError("Intervalo auditado divergente")
    return manifest
def load_manifest(path):
    m=json.loads(Path(path).read_text())
    if set(m)!={"mode","source_sha256","source_commit","source_blob","interval","visual","interval_sha256","originalidade","publication","audio"}:
        raise ValueError("Manifesto não sanitizado")
    if m["mode"]!="geo-paper-pilot" or m["source_sha256"]!=SOURCE_SHA or m["source_commit"]!=SOURCE_COMMIT or m["source_blob"]!=SOURCE_BLOB or m["publication"] is not False or m["audio"] is not False:
        raise ValueError("Proveniência/permissões inválidas")
    v=m["visual"]; i=m["interval"]; o=m["originalidade"]
    if set(v)!=set(FIELDS) or i!={"start_frame":424,"end_frame_exclusive":655,"frames":231,"fps":30,"plan_id":4} or v["id"]!=4 or v["frames"]!=231:
        raise ValueError("Plano/intervalo sem direção")
    if o["estado"]!="SEM_COINCIDENCIA_DETECTADA" or o["comparados"]<7 or o["publicar"] is not False:
        raise ValueError("Originalidade não verificada integralmente")
    if m["interval_sha256"]!=INTERVAL_SHA or digest(canonical({"source_sha256":SOURCE_SHA,"interval":i,"visual":v}))!=m["interval_sha256"]:
        raise ValueError("Hash do intervalo não confere")
    return m
def brief(m):
    p=m["visual"]; words=p["texto"].split(); dur=p["frames"]/30
    if p["destaque"] not in words or len(words)<2: raise ValueError("Legenda")
    return {"id":"nz-geo-lua-p4","title":"A Lua não muda de forma","size":[720,1280],"fps":30,
            "beats":[{"id":"geo-lua-p4","line":p["texto"],"seconds":dur,"global_frame_start":m["interval"]["start_frame"],
                     "frames":p["frames"],"words":[{"word":w,"key":w==p["destaque"],"start":i*.48*dur/len(words),"end":(i+1)*.48*dur/len(words)} for i,w in enumerate(words)]}]}
def prepare(kit,manifest):
    m=load_manifest(manifest)
    import runpy
    old=runpy.run_path(str(HERE/"preparar.py"))
    with (ROOT/"docs/NZ-ORIGENS.tsv").open() as f:
        row=next(r for r in csv.DictReader(f,delimiter="\t") if r["id"]=="reel-skills-cut-paper")
    pin=subprocess.check_output(["git","-C",str(kit),"rev-parse","HEAD"],text=True).strip()
    path=kit/row["manifesto"]; src=path.with_name("story.js")
    oid=subprocess.check_output(["git","hash-object",str(src)],text=True).strip()
    if pin!=PIN or row["commit"]!=PIN or digest(path.read_bytes())!=row["sha256"] or oid!=row["exemplo_git"]:
        raise ValueError("Origem nativa divergente")
    # Reuse exactly the same audited helper-extraction boundary as preparar.py.
    adapted=old["adapt"](src.read_text(),"reel-skills-cut-paper")
    prefix=adapted.split("// A preparação injeta",1)[0]
    if prefix.count("  const ")!=4 or "RS.define(" in prefix: raise ValueError("API do kit mudou")
    dest=kit/"nz-geo-lua-p4"; dest.mkdir()
    shutil.copyfile(kit/"template/index.html",dest/"index.html"); shutil.copyfile(kit/"LICENSE",dest/"LICENSE")
    package=brief(m)
    (dest/"brief.js").write_text("globalThis.STORY = "+json.dumps(package,ensure_ascii=False)+";\n")
    (dest/"story.js").write_text("RS.cues = () => [];\n"+prefix+(HERE/"papel_geo_lua.js").read_text()+"\n})();\n")
    shutil.copyfile(manifest,dest/"pilot-receipt.json")
def main():
    p=argparse.ArgumentParser(); sub=p.add_subparsers(dest="action",required=True)
    e=sub.add_parser("extract"); e.add_argument("source",type=Path); e.add_argument("output",type=Path); e.add_argument("--plan",type=int,default=4); e.add_argument("--prior",type=Path,action="append",default=[])
    b=sub.add_parser("prepare"); b.add_argument("kit",type=Path); b.add_argument("manifest",type=Path)
    a=p.parse_args()
    if a.action=="extract":
        sys.path.insert(0,str(ROOT/"pipeline/scripts"))
        from nz_originalidade import comparar,bases
        refs=bases()+[json.loads(x.read_text()) for x in [HERE/"correio.json",HERE/"jardim.json",*a.prior]]
        m=extract(a.source.read_bytes(),a.plan,refs,comparar)
        a.output.write_text(json.dumps(m,ensure_ascii=False,indent=2)+"\n")
    else: prepare(a.kit,a.manifest)
if __name__=="__main__": main()
