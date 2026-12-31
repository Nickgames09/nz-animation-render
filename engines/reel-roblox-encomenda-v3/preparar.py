"""Use the audited MIT native Roblox Blocky style, excluding stock scenes/assets."""
import hashlib,json,subprocess,sys,shutil
from pathlib import Path
HERE=Path(__file__).resolve().parent
PIN="abb8f8b0849714fe220bf7a8c49b4e00b6e96079"
PACK="styles/game-and-retro/roblox-blocky"
MANIFEST="4b468b21f927bda861542a7aad584e89482f64ed16a45f9f8ad7974d2f17150f"
BLOB="64dbc3590e511e5229d446c26a38b2998444431c"
def require(ok,msg):
 if not ok:raise ValueError(msg)
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def extract(native):
 a="  const pl = ";b="\n  const reset = "
 require(native.count(a)==1 and native.count(b)==1,"Native avatar boundaries")
 kept=native[native.index(a):native.index(b)]
 require("const avatar = " in kept and "const rb = " in kept and "R3.make(" not in kept and "rocket" not in kept.lower(),"Native avatar helper scope")
 return kept
def build(kit,dest):
 require(subprocess.check_output(["git","-C",str(kit),"rev-parse","HEAD"],text=True).strip()==PIN,"Pin mismatch")
 pack=kit/PACK;require(sha(pack/"SKILL.md")==MANIFEST,"Manifest mismatch")
 require(subprocess.check_output(["git","hash-object",str(pack/"story.js")],text=True).strip()==BLOB,"Example blob mismatch")
 require((kit/"LICENSE").read_text().startswith("MIT License"),"License mismatch")
 native=extract((pack/"story.js").read_text())
 tl=(HERE/"timeline.cjs").read_text();require(tl.count("module.exports={state,S,armPlan,gripPoint,boxBodyClear,elbowPlan,forearmClearance};")==1,"Timeline export mismatch")
 tl=tl.replace("module.exports={state,S,armPlan,gripPoint,boxBodyClear,elbowPlan,forearmClearance};","return {state,S,armPlan,gripPoint,boxBodyClear,elbowPlan,forearmClearance};",1)
 body=(HERE/"scene.js").read_text();require(body.count("// NATIVE_ROB_HELPERS")==1,"Source insertion mismatch")
 story="RS.cues=()=>[];\nconst NZRob=(()=>{\n"+tl+"\n})();\n(()=>{\n"+body.replace("// NATIVE_ROB_HELPERS",native,1)+"\n})();\n"
 # The native template/R3 helpers are retained, but no original exhibit comes in.
 require(story.count("RS.define(")==1 and "R3.make(" not in story and "rocket" not in story.lower(),"Stock scene leaked")
 b={"id":"nz-roblox-encomenda-v3","title":"Uma encomenda no caminho","size":[720,1280],"duration":9,"fps":60,"beats":[]}
 offset=0
 for id,frames,words,key in [("chegada",198,["CHEGOU","A","ENCOMENDA"],2),("entrega",150,["PODE","PEGAR"],1),("agradece",192,["MUITO","OBRIGADA"],1)]:
  d=frames/60;line=" ".join(words);marks=[{"word":w,"key":j==key,"start":offset+.42*d*j/len(words),"end":offset+.42*d*(j+1)/len(words)} for j,w in enumerate(words)]
  b["beats"].append({"id":id,"line":line,"seconds":d,"words":marks});offset+=d
 require(abs(offset-9)<1e-9,"Timeline duration")
 require(dest.resolve().parent==kit.resolve(),"Destination outside kit")
 dest.mkdir(exist_ok=False);shutil.copyfile(kit/"LICENSE",dest/"LICENSE")
 template=(kit/"template/index.html").read_text(); marker='<script src="../kit/story-kit.js"></script>'
 require(template.count(marker)==1,"Readiness insertion contract")
 (dest/"index.html").write_text(template.replace(marker,'<script src="warmup.js"></script>\n'+marker,1))
 shutil.copyfile(HERE/"warmup.js",dest/"warmup.js")
 (dest/"brief.js").write_text("globalThis.STORY="+json.dumps(b,ensure_ascii=False)+";\n")
 (dest/"story.js").write_text(story)
 frame_count=sum(round(beat["seconds"]*b["fps"]) for beat in b["beats"])
 require(frame_count==540 and abs(offset-frame_count/b["fps"])<1e-9,"Frame duration")
 return {"style":"reel-skills-roblox-blocky","pin":PIN,"manifest_sha256":MANIFEST,"example_git_blob":BLOB,"license":"MIT","story_sha256":sha(dest/"story.js"),"timeline_sha256":sha(HERE/"timeline.cjs"),"warmup_sha256":sha(HERE/"warmup.js"),"warmup_source_seeks":16,"frames":frame_count,"fps":b["fps"],"duration":frame_count/b["fps"],"audio":False,"qa_artistico":"PENDENTE","publicacao":False}
if __name__=="__main__":print(json.dumps(build(Path(sys.argv[1]),Path(sys.argv[2])),ensure_ascii=False,indent=2))
