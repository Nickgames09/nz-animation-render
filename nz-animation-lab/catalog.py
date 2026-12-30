"""Inventory existing animation assets without executing third-party code."""
import json, re, subprocess
from pathlib import Path
from collections import Counter
ROOT=Path(__file__).resolve().parent.parent
def inventory():
    paths=subprocess.check_output(["git","ls-files","-z"],cwd=ROOT).decode().split("\0")
    entries=[]
    for name in sorted(filter(None,paths)):
        p=Path(name)
        if p.parts[0]=="nz-animation-lab": continue
        kind=None
        if p.suffix.lower() in {".mp4",".webm",".gif",".mov"}: kind="demo"
        elif p.suffix.lower() in {".svg",".png",".webp",".psd"}: kind="art"
        elif p.suffix.lower() in {".js",".mjs",".ts",".py",".html",".blend"}: kind="engine_or_scene"
        elif p.parts[:2]==(".github","workflows"): kind="workflow"
        elif re.search(r"style|estilo|catalog|manifest|piece|scene",name,re.I) and p.suffix.lower() in {".json",".md",".yaml",".yml"}: kind="metadata"
        if kind:
            entries.append({"path":name,"group":p.parts[0],"kind":kind,"review":"pending"})
    return {"schema":1,"note":"Candidate assets, not a verified count of unique styles.","counts":dict(Counter(e["kind"] for e in entries)),"entries":entries}
if __name__=="__main__":
    print(json.dumps(inventory(),ensure_ascii=False,indent=2))
