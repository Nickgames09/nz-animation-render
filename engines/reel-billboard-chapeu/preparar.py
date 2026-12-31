"""Use the audited MIT native Billboard 2.5D style, excluding stock scenes/assets."""
import hashlib,json,subprocess,sys,shutil
from pathlib import Path
HERE=Path(__file__).resolve().parent
PIN="abb8f8b0849714fe220bf7a8c49b4e00b6e96079"
PACK="styles/3d-and-cinematic/billboard-2-5d"
MANIFEST="3d059010f99ffd5286aeb138e7074bb4b4c12263c5e3f21489fef9a98b2aad3b"
BLOB="ca5c21f89e5742485e0427e8ce8a2db27eb978e7"
def require(ok,msg):
 if not ok:raise ValueError(msg)
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def extract(native):
 kept=[]
 for prefix in ("  const board = ","  const again = "):
  lines=[line for line in native.splitlines() if line.startswith(prefix)]
  require(len(lines)==1 and lines[0].endswith(";"),"Pack helpers changed")
  kept+=lines
 require(not any("R3.make(" in l for l in kept),"Stock scene forbidden")
 return "\n".join(kept)
def build(kit,dest):
 require(subprocess.check_output(["git","-C",str(kit),"rev-parse","HEAD"],text=True).strip()==PIN,"Pin mismatch")
 pack=kit/PACK;require(sha(pack/"SKILL.md")==MANIFEST,"Manifest mismatch")
 require(subprocess.check_output(["git","hash-object",str(pack/"story.js")],text=True).strip()==BLOB,"Example blob mismatch")
 require((kit/"LICENSE").read_text().startswith("MIT License"),"License mismatch")
 native=extract((pack/"story.js").read_text())
 tl=(HERE/"timeline.cjs").read_text();require(tl.count("module.exports={state};")==1,"Timeline export mismatch")
 tl=tl.replace("module.exports={state};","return {state};",1)
 body=(HERE/"scene.js").read_text();require(body.count("// NATIVE_BOARD_HELPERS")==1,"Source insertion mismatch")
 story="RS.cues=()=>[];\nconst NZBill=(()=>{\n"+tl+"\n})();\n(()=>{\n"+body.replace("// NATIVE_BOARD_HELPERS",native,1)+"\n})();\n"
 # The native template/R3 helpers are retained, but no original exhibit comes in.
 require(story.count("RS.define(")==1 and "R3.make(" not in story and "rocket" not in story.lower(),"Stock scene leaked")
 b={"id":"nz-billboard-chapeu","title":"O vento levou o chapéu","size":[720,1280],"duration":8,"fps":60,"beats":[]}
 offset=0
 for id,frames,words,key in [("vento",126,["O","VENTO","LEVOU"],1),("corrida",177,["CORRE","ATRÁS"],0),("captura",177,["PEGOU","SEU","CHAPÉU"],0)]:
  d=frames/60;line=" ".join(words);marks=[{"word":w,"key":j==key,"start":offset+.42*d*j/len(words),"end":offset+.42*d*(j+1)/len(words)} for j,w in enumerate(words)]
  b["beats"].append({"id":id,"line":line,"seconds":d,"words":marks});offset+=d
 require(abs(offset-8)<1e-9,"Timeline duration")
 require(dest.resolve().parent==kit.resolve(),"Destination outside kit")
 dest.mkdir(exist_ok=False);shutil.copyfile(kit/"LICENSE",dest/"LICENSE")
 template=(kit/"template/index.html").read_text(); marker='<script src="../kit/story-kit.js"></script>'
 require(template.count(marker)==1,"Readiness insertion contract")
 (dest/"index.html").write_text(template.replace(marker,'<script src="warmup.js"></script>\n'+marker,1))
 shutil.copyfile(HERE/"warmup.js",dest/"warmup.js")
 (dest/"brief.js").write_text("globalThis.STORY="+json.dumps(b,ensure_ascii=False)+";\n")
 (dest/"story.js").write_text(story)
 return {"style":"reel-skills-billboard-2-5d","pin":PIN,"manifest_sha256":MANIFEST,"example_git_blob":BLOB,"license":"MIT","story_sha256":sha(dest/"story.js"),"timeline_sha256":sha(HERE/"timeline.cjs"),"warmup_sha256":sha(HERE/"warmup.js"),"warmup_source_seeks":16,"frames":480,"fps":60,"duration":8,"audio":False,"qa_artistico":"PENDENTE","publicacao":False}
if __name__=="__main__":print(json.dumps(build(Path(sys.argv[1]),Path(sys.argv[2])),ensure_ascii=False,indent=2))
