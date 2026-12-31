"""Prepare exact Geo Moon episode intervals without executing a render.
The gateway has a strict visual-only envelope. Text is data, never evaluated.
"""
import argparse,csv,hashlib,json,runpy,shutil,subprocess
from pathlib import Path
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
SOURCE_SHA="fceab618c451292cf4a01dfde1fe7684ccc745585f50b224781595e683fa74ac"
PIECE_SHA="d5849895656d9b54302cada8eb64e28bf8401fb3f0911b42333ca01b741bf0f3"
PIN="abb8f8b0849714fe220bf7a8c49b4e00b6e96079"
FIELDS={"titulo","tema","motor","tipo","fps","duracao_segundos","total_frames","planos"}
P4_SHA="40327a5d66164e6d644787afe7d2f63c5d18f59b90703797e80c0d15c6f02e00"
PLAN_FIELDS={"id","frames","acao","fundo","camera","texto","destaque","elementos"}
def canonical(x):
    return (json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(",",":"),allow_nan=False)+"\n").encode("utf-8")
def digest(x):return hashlib.sha256(x).hexdigest()
def need(ok,msg):
    if not ok:raise ValueError(msg)
def validate(w):
    need(type(w) is dict and set(w)=={"schema","operacao","destino","origem_sha256","pedido","peca"},"Envelope fora do contrato")
    need(type(w["schema"]) is int and w["schema"]==2 and w["operacao"] in {"validar","check","render"} and w["destino"]=="github-public-review" and w["origem_sha256"]==SOURCE_SHA,"Origem/operação/destino inválido")
    p=w["peca"]; r=w["pedido"]
    need(type(r) is dict and set(r)=={"schema","id","modo","motor","peca"} and type(r["schema"]) is int and r["schema"]==1 and r["modo"]=="episodio-autonomia" and r["motor"]=="reel-recorte-papel" and r["peca"]=="ep3-papel-lua","Pedido fora do contrato")
    need(type(r["id"]) is str and 0<len(r["id"])<=80 and all(c.isascii() and (c.isalnum() or c in "-_") for c in r["id"]),"ID inválido")
    need(type(p) is dict and set(p)==FIELDS and digest(canonical(p))==PIECE_SHA,"Manifesto visual integral divergente")
    need((p["tipo"],p["motor"],p["fps"],p["total_frames"])==("episodio-autonomia","reel-recorte-papel",30,2162),"Perfil divergente")
    need([s["id"] for s in p["planos"]]==list(range(1,13)) and all(set(s)==PLAN_FIELDS and type(s["frames"]) is int and s["frames"]>0 for s in p["planos"]) and sum(s["frames"] for s in p["planos"])==2162,"Planos divergentes")
    return p
def verify_private(raw,w):
    p=validate(w)
    need(digest(raw)==SOURCE_SHA,"JSON original privado divergente")
    d=json.loads(raw)
    need({k:d[k] for k in FIELDS}==p,"Normalização divergente")
def plan(w,interval):
    p=validate(w)
    need(type(interval) is dict and set(interval)=={"start_frame","frames","shot_id"},"Intervalo precisa start_frame, frames, shot_id")
    a,n,shot=interval["start_frame"],interval["frames"],interval["shot_id"]
    need(type(a) is int and type(n) is int and a>=0 and n>0 and a+n<=2162 and (shot is None or type(shot) is int and 1<=shot<=12),"Intervalo inválido")
    end=a+n; cursor=0; seg=[]
    for s in p["planos"]:
        z=cursor+s["frames"]; start=max(a,cursor); stop=min(end,z)
        if start<stop:seg.append({"shot_id":s["id"],"start_frame":start,"end_frame_exclusive":stop,"frames":stop-start,"shot_frame_offset":start-cursor,"shot_start_frame":cursor,"shot_frames":s["frames"]})
        cursor=z
    need((len(seg)==1 and seg[0]["shot_id"]==shot) or (len(seg)>1 and shot is None),"shot_id não corresponde aos quadros")
    need(sum(s["frames"] for s in seg)==n,"Intervalo incompleto")
    key={"source_sha256":SOURCE_SHA,"piece_sha256":PIECE_SHA,"render_interval":interval,"segments":seg}
    h=digest(canonical(key))
    return {**key,"interval_sha256":h,"origem_sha256_declarado":SOURCE_SHA,"sha256_peca_canonica":PIECE_SHA,"sha256_intervalo_canonico":h,
            "state":"PREPARED_NOT_RENDERED","estado":"prepared_not_rendered","publication":False,"publicacao":False,"audio":False,
            "qa_artistico":"PENDENTE","fps":30,"mode":"episode-visual-adapter","p4_pilot_interval_sha256":P4_SHA}
def brief(w,m):
    p=validate(w); expected=plan(w,m["render_interval"]);need(m==expected,"Recibo divergente")
    start=m["render_interval"]["start_frame"]; out=[]
    for seg in m["segments"]:
        s=p["planos"][seg["shot_id"]-1]; ws=s["texto"].split()
        need(s["destaque"] in ws,"Destaque fora da legenda")
        # Word times are relative to output, but derive from original shot.
        # For a cropped interval, already revealed words have negative starts.
        local=(seg["shot_start_frame"]-start)/30; dur=seg["shot_frames"]/30
        marks=[{"word":v,"key":v==s["destaque"],"start":local+i*.48*dur/len(ws),"end":local+(i+1)*.48*dur/len(ws)} for i,v in enumerate(ws)]
        out.append({"id":s["id"],"line":s["texto"],"words":marks,"seconds":seg["frames"]/30,
                    "global_frame_start":seg["start_frame"],"frames":seg["frames"],"shot_start_frame":seg["shot_start_frame"],"shot_frames":seg["shot_frames"]})
    return {"id":"nz-geo-lua-episode","title":p["titulo"],"size":[720,1280],"fps":30,"duration":m["render_interval"]["frames"]/30,"beats":out}
def prepare(kit,w,interval,dest):
    m=plan(w,interval)
    with (ROOT/"docs/NZ-ORIGENS.tsv").open() as f:row=next(r for r in csv.DictReader(f,delimiter="\t") if r["id"]=="reel-skills-cut-paper")
    pin=subprocess.check_output(["git","-C",str(kit),"rev-parse","HEAD"],text=True).strip()
    path=kit/row["manifesto"];src=path.with_name("story.js")
    oid=subprocess.check_output(["git","hash-object",str(src)],text=True).strip()
    need(pin==PIN and row["commit"]==PIN and digest(path.read_bytes())==row["sha256"] and oid==row["exemplo_git"],"Origem Reel divergente")
    old=runpy.run_path(str(HERE/"preparar.py"))
    prefix=old["adapt"](src.read_text(),"reel-skills-cut-paper").split("// A preparação injeta",1)[0]
    need(prefix.count("  const ")==4 and "RS.define(" not in prefix,"API do pack mudou")
    p4=(HERE/"papel_geo_lua.js").read_text()
    need(p4.count("RS.story.beats[0]")==1,"Contrato P4 mudou")
    # Generated composition changes only the source-beat lookup in the P4 byte-for-byte original.
    p4=p4.replace("RS.story.beats[0]","k.beat",1)
    dest=dest.resolve();need(dest.parent==kit.resolve(),"Destino deve ser subpasta nova do kit")
    dest.mkdir();shutil.copyfile(kit/"template/index.html",dest/"index.html");shutil.copyfile(kit/"LICENSE",dest/"LICENSE")
    (dest/"brief.js").write_text("globalThis.STORY = "+json.dumps(brief(w,m),ensure_ascii=False)+";\n")
    (dest/"story.js").write_text("RS.cues = () => [];\n"+prefix+p4+"\n"+(HERE/"papel_geo_episode.js").read_text()+"\n})();\n")
    (dest/"interval-receipt.json").write_bytes(canonical(m))
    return m
def main():
    p=argparse.ArgumentParser();sub=p.add_subparsers(dest="cmd",required=True)
    for c in ("plan","prepare","verify-private"):
        a=sub.add_parser(c);a.add_argument("envelope",type=Path)
        if c!="verify-private":a.add_argument("interval",type=Path)
        if c=="prepare":a.add_argument("kit",type=Path);a.add_argument("dest",type=Path)
        if c=="verify-private":a.add_argument("source",type=Path)
    a=p.parse_args();w=json.loads(a.envelope.read_text())
    if a.cmd=="verify-private":verify_private(a.source.read_bytes(),w);print(json.dumps({"source_verified":True,"source_sha256":SOURCE_SHA,"piece_sha256":PIECE_SHA}));return
    i=json.loads(a.interval.read_text())
    m=plan(w,i) if a.cmd=="plan" else prepare(a.kit,w,i,a.dest)
    print(canonical(m).decode(),end="")
if __name__=="__main__":main()
