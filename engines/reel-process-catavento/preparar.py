"""Use the audited MIT native Process 3D Host style, excluding stock scenes/assets."""
import hashlib,json,subprocess,sys,shutil
from pathlib import Path
HERE=Path(__file__).resolve().parent
PIN="abb8f8b0849714fe220bf7a8c49b4e00b6e96079"
PACK="styles/3d-and-cinematic/process-3d-host"
MANIFEST="3aeeec729950729ab6524aa9b72b3babfe9b30fbe843762085f169aa4c3ef810"
BLOB="b1e3f23217d154427c687f70b607a5f72800924f"
def require(ok,msg):
 if not ok:raise ValueError(msg)
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def extract(native):
 st=[l for l in native.splitlines() if l.startswith("  const M = {}, st = ")]
 glass=[l for l in native.splitlines() if l.startswith("      const s = w.scene; A.glass = ")]
 require(len(st)==1 and len(glass)==1 and ", mat = " in st[0],"Pack material signatures changed")
 st=st[0].split(", mat = ",1)[0].replace("  const M = {}, st = ","const st = ",1)+";"
 glass=glass[0].replace("      const s = w.scene; ","",1)
 require("A.fres" in glass and "GR" in glass and "CY" in glass,"Native glass contract changed")
 return st,glass
def build(kit,dest):
 require(subprocess.check_output(["git","-C",str(kit),"rev-parse","HEAD"],text=True).strip()==PIN,"Pin mismatch")
 pack=kit/PACK;require(sha(pack/"SKILL.md")==MANIFEST,"Manifest mismatch")
 require(subprocess.check_output(["git","hash-object",str(pack/"story.js")],text=True).strip()==BLOB,"Example blob mismatch")
 require((kit/"LICENSE").read_text().startswith("MIT License"),"License mismatch")
 native_st,native_glass=extract((pack/"story.js").read_text())
 tl=(HERE/"timeline.cjs").read_text();require(tl.count("module.exports={state};")==1,"Timeline export mismatch")
 tl=tl.replace("module.exports={state};","return {state};",1)
 body=(HERE/"scene.js").read_text();require(body.count("// NATIVE_ST")==1 and body.count("// NATIVE_GLASS")==1,"Source insertion mismatch")
 story="RS.cues=()=>[];\nconst NZProcess=(()=>{\n"+tl+"\n})();\n(()=>{\n"+body.replace("// NATIVE_ST",native_st,1).replace("// NATIVE_GLASS",native_glass,1)+"\n})();\n"
 # The native template/R3 helpers are retained, but no original exhibit comes in.
 require(story.count("RS.define(")==1 and "R3.make(" not in story and "rocket" not in story.lower(),"Stock scene leaked")
 b={"id":"nz-process-catavento","title":"Como nasce o catavento","size":[720,1280],"duration":9,"fps":60,"beats":[]}
 offset=0
 for id,frames,words,key in [("pas",199,["PÁS","SE","ENCAIXAM"],2),("tampa",101,["TAMPA","FIXA"],0),("giro",240,["AGORA","PODE","GIRAR"],2)]:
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
 require(frame_count==540 and abs(offset-frame_count/b["fps"])<1e-9,"Frame-derived duration")
 return {"style":"reel-skills-process-3d-host","pin":PIN,"manifest_sha256":MANIFEST,"example_git_blob":BLOB,"license":"MIT","story_sha256":sha(dest/"story.js"),"timeline_sha256":sha(HERE/"timeline.cjs"),"warmup_sha256":sha(HERE/"warmup.js"),"warmup_source_seeks":16,"frames":frame_count,"fps":b["fps"],"duration":frame_count/b["fps"],"audio":False,"qa_artistico":"PENDENTE","publicacao":False}
if __name__=="__main__":print(json.dumps(build(Path(sys.argv[1]),Path(sys.argv[2])),ensure_ascii=False,indent=2))
